"use server";

import { PublicFormRecord, Responses, SignedURLMap } from "@lib/types";
import { normalizeFormResponses } from "./lib/server/normalizeFormResponses";
import { processFormData } from "./lib/server/processFormData";
import { logMessage } from "@lib/logger";
import { getTemplateClosureState } from "@lib/templates/queries/getTemplateClosureState";
import { getPublicTemplateByID } from "@lib/templates/queries/getPublicTemplateByID";
import { FormStatus } from "@gcforms/types";
import { verifyHCaptchaToken } from "@gcforms/hcaptcha/server";
import { dateHasPast } from "@lib/utils";
import { validateVisibleElements } from "@gcforms/core";
import {
  getFormNotificationInterval,
  prepareFormSubmissionEmail,
  updateNotificationMarker,
} from "@lib/formEmailOrchestration";
import { sendDefaultEmail } from "@lib/integration/notifyConnector";
import { traceFunction } from "@lib/otel";

import { MissingFormDataError } from "./lib/client/exceptions";
import { valuesMatchErrorContainsElementType } from "@gcforms/core";
import { shouldCheckCaptcha } from "@lib/utils/shouldCheckCaptcha";

import { randomUUID } from "crypto";
import { getClientIp } from "@lib/ip";
import { getAppSettingAsBoolean } from "@lib/appSettings";

// The maximum allowed score for hCaptcha verification. Scores above this threshold are considered suspicious.
const HCAPTCHA_MAX_ALLOWED_SCORE = 0.79;
const FORM_CLOSED_CHECK_TIMEOUT_MS = 5000;

// Public facing functions - they can be used by anyone who finds the associated server action identifer

// A pre-check optimization to exit a flow early when the form is already closed
export async function isFormClosed(formId: string): Promise<boolean> {
  logMessage.info("[server-action][isFormClosed] Started");
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => {
      logMessage.warn(
        `Form closure check timed out after ${FORM_CLOSED_CHECK_TIMEOUT_MS}ms for formId ${formId}`
      );
      resolve(null);
    }, FORM_CLOSED_CHECK_TIMEOUT_MS);
  });

  try {
    // Handling case of a slow cache/DB lookup that could theoretically block the next hCaptcha
    // step indefinitely. SubmitForm still does the main closed check using the template.
    const closedDetails = await Promise.race([getTemplateClosureState(formId), timeout]);
    if (closedDetails && closedDetails.isPastClosingDate) {
      return true;
    }

    return false;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    logMessage.info("[server-action][isFormClosed] Finished");
  }
}

export async function submitForm(
  values: Responses,
  language: string,
  formRecordOrId: PublicFormRecord | string,
  isPreview: boolean,
  captchaToken?: string | undefined,
  fileChecksums?: Record<string, string>
): Promise<{
  id: string;
  submissionId?: string;
  error?: Error;
  fileURLMap?: SignedURLMap;
}> {
  return traceFunction("submitForm", async () => {
    const formId = typeof formRecordOrId === "string" ? formRecordOrId : formRecordOrId.id;

    const logPrefix = `[server-action][submitForm][${randomUUID()}]`;
    const started = Date.now();
    logMessage.info(`${logPrefix} Starting form submission flow`);

    try {
      const template = await getPublicTemplateByID(formId, isPreview ? "draft" : "published");

      if (!template) {
        throw new Error(`Could not find any form associated to identifier ${formId}`);
      }

      if (template.closingDate && dateHasPast(Date.parse(template.closingDate))) {
        logMessage.info(`${logPrefix} Rejected: form closed`);
        return {
          id: formId,
          error: { name: FormStatus.FORM_CLOSED_ERROR, message: "Form is closed" },
        };
      }

      const hCaptchaEnabledSetting: boolean =
        await getAppSettingAsBoolean("hCaptchaEnabledSetting");

      // TODO: Follow up by using the selected version's publication status here, so a draft
      // preview of a published template can be distinguished from the published form.
      const shouldVerifyHCaptcha = shouldCheckCaptcha(
        template?.isPublished,
        hCaptchaEnabledSetting
      );

      if (shouldVerifyHCaptcha) {
        logMessage.info(`${logPrefix} Verifying CAPTCHA`);
        const captchaSecret = process.env.HCAPTCHA_SITE_VERIFY_KEY;
        if (!captchaSecret) {
          logMessage.warn(`${logPrefix} Rejected: CAPTCHA configuration missing`);
          logMessage.info(`hCaptcha: missing siteVerifyKey for formId ${formId}`);
          return {
            id: formId,
            error: {
              name: FormStatus.CAPTCHA_VERIFICATION_ERROR,
              message: "Captcha verification failure",
            },
          };
        }

        const captchaResult = await verifyHCaptchaToken(captchaToken, {
          secret: captchaSecret,
          siteKey: process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY,
          remoteIp: captchaToken ? String(await getClientIp()) : undefined,
          maxAllowedScore: HCAPTCHA_MAX_ALLOWED_SCORE,
          logger: {
            info: (message) => logMessage.info(`${message} for formId ${formId}`),
            warn: (message) => logMessage.warn(`${message} for formId ${formId}`),
          },
        });
        if (!captchaResult.verified) {
          logMessage.info(`${logPrefix} Rejected: CAPTCHA verification failed`);
          return {
            id: formId,
            error: {
              name: FormStatus.CAPTCHA_VERIFICATION_ERROR,
              message: "Captcha verification failure",
            },
          };
        }
      }

      /**
       * This validation runs the client-side validation on the server.
       */
      const validateOnSubmitResult = validateVisibleElements(values, {
        formRecord: template,
      });

      if (Object.keys(validateOnSubmitResult.errors).length !== 0) {
        logMessage.info(
          `[server-action][submitForm] Detected validation errors on form ${formId}. Errors: ${JSON.stringify(
            validateOnSubmitResult
          )}`
        );

        // 👉 Keeping in "passive mode" for now.
        // Uncomment following line to throw validation error from server.
        // throw new MissingFormDataError("Form data validation failed");
      }

      // ⚠️ Specifically catch file input errors
      if (validateOnSubmitResult.valueMatchErrors) {
        const hasFileInputErrors = valuesMatchErrorContainsElementType(
          validateOnSubmitResult.valueMatchErrors,
          "fileInput"
        );
        if (hasFileInputErrors) {
          throw new MissingFormDataError("Form data validation failed due to file input errors");
        }
      }

      const version = template.versionNumber || 1;
      const formData = normalizeFormResponses(template, values);

      logMessage.info(`${logPrefix} Scheduling submission notification`);
      const notificationId = await scheduleFormSubmissionNotification(
        formId,
        template.form.titleEn,
        template.form.titleFr
      );

      logMessage.info(`${logPrefix} Processing form data`);
      const { submissionId, fileURLMap } = await processFormData({
        responses: formData,
        securityAttribute: template.securityAttribute,
        formId,
        version,
        language,
        fileChecksums,
        // If non-null will be used in the reliability lambda to kick off the deferred notification pipeline
        notificationId,
      });

      logMessage.info(`${logPrefix} Completed in ${Date.now() - started}ms`);
      return { id: formId, submissionId, fileURLMap };
    } catch (e) {
      logMessage.warn(`${logPrefix} Failed after ${Date.now() - started}ms`);
      logMessage.error(
        `Could not submit response for form ${formId}. Received error: ${(e as Error).message}`
      );

      return { id: formId, error: { name: (e as Error).name, message: (e as Error).message } };
    }
  });
}

const scheduleFormSubmissionNotification = async (
  formId: string,
  formTitleEn: string,
  formTitleFr: string
): Promise<string | undefined> => {
  try {
    const interval = await getFormNotificationInterval(formId);
    if (!interval) return undefined;

    const notificationEmailType = await updateNotificationMarker(formId, interval);
    if (!notificationEmailType) return undefined;

    const emailData = await prepareFormSubmissionEmail(
      formId,
      formTitleEn,
      formTitleFr,
      notificationEmailType
    );
    if (!emailData) return undefined;

    const notificationId = randomUUID();

    /**
     * Not using await here to avoid adding extra latency in the submission flow.
     * Because the infra pipeline does not process submissions right away, the notification data should have enough time to get in DynamoDB before the Reliability lambda request its processing
     */
    sendDefaultEmail({
      to: emailData.emails,
      subject: emailData.subject,
      body: emailData.formResponse,
      options: { mode: "deferred", notificationId },
    }).catch((error) =>
      logMessage.warn(
        `scheduleFormSubmissionNotification: failed to send deferred email via notification pipeline. Form ID: ${formId}. Reason: ${(error as Error).message}`
      )
    );

    return notificationId;
  } catch (error) {
    logMessage.warn(
      `scheduleFormSubmissionNotification processing failed for form ${formId}. Reason: ${(error as Error).message}`
    );

    return undefined;
  }
};
