"use client";

import {
  Alert,
  FormAdapterProvider,
  FormFlowProvider,
  FormTranslationProvider,
  SubmitProgress,
  TextPage,
  getFormInitialValues,
  mergeFormValuesWithInitialValues,
  type FormValues,
  type Language,
  type PublicFormRecord,
  type Responses,
} from "@gcforms/form-components";
import { useFormAdapter } from "@gcforms/form-components/react";
import { useHCaptcha } from "@gcforms/hcaptcha/client";
import { FormStatus } from "@gcforms/types";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "@fillerI18n/client";
import {
  copyObjectExcludingFileContent,
  generateFileChecksums,
  hasFiles,
} from "@fillerLib/client/files";
import { logMessage } from "@fillerLib/logger";
import { shouldCheckCaptcha } from "@fillerLib/form";
import { submitForm, isFormClosed } from "./actions";
import { uploadFile } from "./lib/client/fileUploader";
import { FormPages } from "./form-pages";
import { validateForm } from "./form-helpers";
import { createFormI18n } from "./form-i18n";

export function FormWrapper({
  formRecord,
  header,
  language,
  hCaptchaEnabledSetting,
  initialResponses,
}: {
  formRecord: PublicFormRecord;
  header: React.ReactNode;
  language: Language;
  hCaptchaEnabledSetting: boolean;
  initialResponses?: Responses;
}) {
  const { t } = useTranslation(["common", "captcha"]);
  const formI18n = useMemo(() => createFormI18n(language), [language]);
  const router = useRouter();
  const [submission, setSubmission] = useState<{
    id: string;
    submissionId?: string;
  }>();
  const [submissionError, setSubmissionError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const currentGroupRef = useRef("start");
  const onGroupChange = useCallback((group: string) => {
    currentGroupRef.current = group;
  }, []);
  const [restoredSession, setRestoredSession] = useState<{
    values: Responses;
    currentGroup?: string;
  }>();
  const initialValues = useMemo(
    () =>
      (restoredSession?.values ?? initialResponses)
        ? mergeFormValuesWithInitialValues(
            formRecord,
            language,
            restoredSession?.values ?? initialResponses!,
          )
        : getFormInitialValues(formRecord, language),
    [formRecord, initialResponses, language, restoredSession],
  );
  const resetKey = `${formRecord.id}:${formRecord.versionNumber}:${restoredSession?.currentGroup ?? ""}`;
  const adapter = useFormAdapter(() => initialValues, resetKey);
  const siteKey = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY?.trim() ?? "";
  const captchaEnabled =
    shouldCheckCaptcha(formRecord.isPublished, hCaptchaEnabledSetting) &&
    Boolean(siteKey);
  const { captcha, execute, reset } = useHCaptcha({
    enabled: captchaEnabled,
    language,
    logger: logMessage,
    siteKey,
    onSuspiciousError: () => setCaptchaFailed(true),
  });

  useEffect(() => {
    const saved = sessionStorage.getItem(`gcforms:${formRecord.id}`);
    if (saved) {
      sessionStorage.removeItem(`gcforms:${formRecord.id}`);
      queueMicrotask(() => {
        try {
          const parsed = JSON.parse(saved) as {
            values: Responses;
            currentGroup?: string;
          };
          setRestoredSession(parsed);
        } catch (error) {
          logMessage.error(error as Error);
        }
      });
    }

    const saveProgress = (event: Event) => {
      const href = (event as CustomEvent<string> & { href?: string }).href;
      if (!href) return;
      const { valuesWithoutFileContent } = copyObjectExcludingFileContent(
        adapter.values,
      );
      sessionStorage.setItem(
        `gcforms:${formRecord.id}`,
        JSON.stringify({
          values: valuesWithoutFileContent,
          currentGroup: currentGroupRef.current,
        }),
      );
      window.location.href = href;
    };
    window.addEventListener("saveformdata", saveProgress);
    return () => window.removeEventListener("saveformdata", saveProgress);
  }, [adapter.values, formRecord.id]);

  async function onSubmit() {
    if (submitting) return;
    if (await isFormClosed(formRecord.id)) {
      setSubmissionError(t("form-closed-error"));
      router.refresh();
      return;
    }

    try {
      setSubmissionError(undefined);
      const captchaResult = captchaEnabled
        ? await execute()
        : ({ verified: true, token: undefined } as const);
      if (!captchaResult.verified) {
        if (captchaResult.reason !== "cancelled")
          setSubmissionError(t("server-error"));
        return;
      }
      setSubmitting(true);

      const validation = validateForm(formRecord, adapter.values, "", t);
      const visibleValues = Object.fromEntries(
        Object.entries(adapter.values).filter(([id]) =>
          validation.visibleElementIds.has(id),
        ),
      ) as Responses;
      const { valuesWithoutFileContent, fileObjects } =
        copyObjectExcludingFileContent(visibleValues);
      const checksums = await generateFileChecksums(fileObjects);
      const result = await submitForm(
        valuesWithoutFileContent,
        language,
        formRecord.id,
        false,
        captchaResult.token,
        checksums,
      );

      if (result.error) {
        if (result.error.name === FormStatus.CAPTCHA_VERIFICATION_ERROR) {
          setCaptchaFailed(true);
        } else {
          setSubmissionError(
            result.error.name === FormStatus.FORM_CLOSED_ERROR
              ? t("form-closed-error")
              : t("server-error"),
          );
        }
        reset();
        return;
      }

      const fileEntries = result.fileURLMap
        ? Object.entries(result.fileURLMap)
        : [];
      if (fileEntries.length !== Object.keys(fileObjects).length) {
        throw new Error(
          `Expected ${Object.keys(fileObjects).length} upload URLs, received ${fileEntries.length}`,
        );
      }
      await Promise.all(
        fileEntries.map(async ([id, signedPost]) => {
          const file = fileObjects[id];
          if (!file) throw new Error(`Missing file data for upload ${id}`);
          return uploadFile(file, signedPost, () => {});
        }),
      );
      setSubmission({ id: result.id, submissionId: result.submissionId });
    } catch (error) {
      logMessage.error(error as Error);
      setSubmissionError(t("server-error"));
      reset();
    } finally {
      setSubmitting(false);
    }
  }

  if (submission) {
    return (
      <FormTranslationProvider i18n={formI18n}>
        <div className="gc-form-wrapper">
          <TextPage formRecord={formRecord} language={language} />
        </div>
      </FormTranslationProvider>
    );
  }

  if (submitting) {
    return (
      <FormTranslationProvider i18n={formI18n}>
        <SubmitProgress
          spinner={!hasFiles(adapter.values)}
          message={t("loading")}
        />
      </FormTranslationProvider>
    );
  }

  if (captchaFailed) {
    return (
      <FormTranslationProvider i18n={formI18n}>
        <div className="gc-form-wrapper">
          <h2>{t("title", { ns: "captcha" })}</h2>
          <p>{t("helpOptions.title", { ns: "captcha" })}</p>
          <ul>
            <li>{t("helpOptions.item1", { ns: "captcha" })}</li>
            <li>{t("helpOptions.item2", { ns: "captcha" })}</li>
            <li>{t("helpOptions.item3", { ns: "captcha" })}</li>
          </ul>
          <p>{t("helpOptions.tryAgain", { ns: "captcha" })}</p>
        </div>
      </FormTranslationProvider>
    );
  }

  return (
    <FormTranslationProvider i18n={formI18n}>
      <FormAdapterProvider useField={adapter.useField}>
        <FormFlowProvider
          key={resetKey}
          formRecord={formRecord}
          values={adapter.values as FormValues}
          initialGroup={restoredSession?.currentGroup}
        >
          <div id="form-filler">
            {header}
            {submissionError && (
              <Alert type="ERROR" heading={t("error")} validation>
                {submissionError}
              </Alert>
            )}
            <FormPages
              adapter={adapter}
              formRecord={formRecord}
              language={language}
              onSubmit={onSubmit}
              submitting={submitting}
              onGroupChange={onGroupChange}
            />
            {captcha}
          </div>
        </FormFlowProvider>
      </FormAdapterProvider>
    </FormTranslationProvider>
  );
}
