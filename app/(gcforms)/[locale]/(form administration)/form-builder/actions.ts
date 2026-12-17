"use server";

import { promises as fs } from "fs";
import { AuthenticatedAction } from "@lib/actions";
import {
  DeliveryOption,
  FormProperties,
  FormRecord,
  SecurityAttribute,
  FormPurpose,
} from "@lib/types";
import { createTemplate as createDbTemplate } from "@lib/templates/mutations/createTemplate";
import { updateTemplate as updateDbTemplate } from "@lib/templates/mutations/updateTemplate";
import { UpdateTemplateCommand, UpdateTemplateAction } from "@lib/templates/types";
import { syncAssignedUsersForTemplate } from "@lib/templates/mutations/syncAssignedUsersForTemplate";
import { removeDeliveryOption } from "@lib/templates/mutations/removeDeliveryOption";
import { serverTranslation } from "@i18n";
import { revalidatePath } from "next/cache";
import { isValidDateString } from "@lib/utils/date/isValidDateString";
import { allowedTemplates, TemplateTypes } from "@lib/utils/form-builder";
import { getFullTemplateByID } from "@lib/templates/queries/getFullTemplateByID";
import { getFormJSONConfig } from "@lib/templates/queries/getFormJSONConfig";
import { isValidEmail } from "@gcforms/core";
import { slugify } from "@lib/client/clientHelpers";
import { sendDefaultEmail } from "@lib/integration/notifyConnector";
import { getOrigin } from "@lib/origin";
import { NotificationsInterval } from "@gcforms/types";
import { redirect } from "next/navigation";
import { logMessage } from "@lib/logger";
import {
  acquireEditLock,
  assertTemplateEditLock,
  publishEditLockPublishedEvent,
  shouldEnforceTemplateEditLockWithVerifiedUserCount,
  TemplateEditLockedError,
} from "@lib/editLocks";
import { validateTemplate, type TemplateValidationProblem } from "@lib/utils/form-builder/validate";
import { isDuplicateChoicesProblem } from "@lib/templates/schemaVersioning/migrationProblemHelpers";
import { authorization } from "@lib/privileges";
import { normalizeGroupsLayout } from "@lib/groups/utils/normalizeGroupsLayout";

const assertTemplateEditLockIfEnabled = async ({
  templateId,
  userId,
}: {
  templateId: string;
  userId: string;
}) => {
  await authorization.canEditForm(templateId);

  if (
    process.env.APP_ENV === "test" ||
    !(await shouldEnforceTemplateEditLockWithVerifiedUserCount(templateId, userId))
  ) {
    return;
  }

  try {
    await assertTemplateEditLock({ templateId, userId });
  } catch (error) {
    if (!(error instanceof TemplateEditLockedError)) {
      throw error;
    }

    const reacquired = await acquireEditLock({
      templateId,
      userId,
    });

    if (!reacquired.isOwner) {
      throw new TemplateEditLockedError(
        "Form is locked for editing until you acquire the lock.",
        reacquired.lock
      );
    }
  }
};

export type CreateOrUpdateTemplateType = {
  id?: string;
  formConfig: FormProperties;
  name?: string;
  deliveryOption?: DeliveryOption;
  securityAttribute?: SecurityAttribute;
  formPurpose?: FormPurpose;
  saveAndResume?: boolean;
  notificationsInterval?: NotificationsInterval;
};

// Public facing functions - they can be used by anyone who finds the associated server action identifer

export const createOrUpdateTemplate = AuthenticatedAction(
  async (
    session,
    {
      id,
      formConfig,
      name,
      deliveryOption,
      securityAttribute,
      formPurpose,
      notificationsInterval,
    }: CreateOrUpdateTemplateType
  ): Promise<{
    formRecord: FormRecord | null;
    error?: string;
    problems?: TemplateValidationProblem[];
  }> => {
    const normalizedFormConfig = {
      ...formConfig,
      groupsLayout: normalizeGroupsLayout(formConfig.groupsLayout),
    };
    const validationResult = validateTemplate(normalizedFormConfig);

    if (!validationResult.valid) {
      const invalidElementIndexes = [
        ...new Set(
          validationResult.errors.flatMap((error) => {
            const match = error.property?.match(/^elements\.(\d+)(?:\.|$)/);
            return match ? [Number(match[1])] : [];
          })
        ),
      ];
      const invalidElements = invalidElementIndexes.map((index) => ({
        index,
        element: normalizedFormConfig.elements[index],
      }));

      logMessage.info(
        `Template validation failed${id ? ` for form ${id}` : ""}: ${JSON.stringify({
          errors: validationResult.errors,
          problems: validationResult.problems.map(({ path, name, message }) => ({
            path,
            code: name,
            message,
            ...(isDuplicateChoicesProblem({ path, name, message })
              ? { classification: "duplicateChoices" }
              : {}),
          })),
          elements: invalidElements,
        })}`
      );
      return { formRecord: null, error: "validationError", problems: validationResult.problems };
    }

    try {
      if (id) {
        try {
          await assertTemplateEditLockIfEnabled({
            templateId: id,
            userId: session.user.id,
          });
          // Note: we only update formConfig in the update flow since other
          // properties (name, deliveryOption, securityAttribute, formPurpose)
          // have their own dedicated update functions called from the settings page.
          const formRecord = await updateDbTemplate({
            action: UpdateTemplateAction.FormConfig,
            formId: id,
            formConfig: normalizedFormConfig,
          });

          return { formRecord };
        } catch (e) {
          if (e instanceof TemplateEditLockedError) {
            return { formRecord: null, error: "editLocked" };
          }
          return { formRecord: null, error: "error" };
        }
      }

      const formRecord = await createDbTemplate({
        userID: session.user.id,
        formConfig: normalizedFormConfig,
        name: name,
        deliveryOption: deliveryOption,
        securityAttribute: securityAttribute,
        formPurpose: formPurpose,
        notificationsInterval,
      });

      if (!formRecord) {
        throw new Error("Failed to create template");
      }

      revalidatePath("/[locale]/forms", "page");

      return { formRecord };
    } catch (_) {
      return { formRecord: null, error: "error" };
    }
  }
);

export const updateTemplate = AuthenticatedAction(
  async (
    session,
    command: UpdateTemplateCommand & {
      redirectAfter?: string;
    }
  ): Promise<{
    formRecord: FormRecord | null;
    error?: string;
  }> => {
    let hasError;
    let response: FormRecord | null = null;

    try {
      await assertTemplateEditLockIfEnabled({
        templateId: command.formId,
        userId: session.user.id,
      });

      switch (command.action) {
        case UpdateTemplateAction.Name:
          response = await updateDbTemplate({
            action: UpdateTemplateAction.Name,
            formId: command.formId,
            name: command.name,
          });
          if (!response) {
            throw new Error(
              `Template update failed for Name. Request information: { ${command.formId}, ${command.name} }`
            );
          }

          return { formRecord: response };
        case UpdateTemplateAction.FormConfig:
          response = await updateDbTemplate({
            action: UpdateTemplateAction.FormConfig,
            formId: command.formId,
            formConfig: command.formConfig,
          });
          if (!response) {
            throw new Error(
              `Template update failed for FormConfig. Request information: { ${command.formId} }`
            );
          }

          return { formRecord: response };
        case UpdateTemplateAction.IsPublished:
          response = await updateDbTemplate({
            action: UpdateTemplateAction.IsPublished,
            formId: command.formId,
            isPublished: command.isPublished,
            publishReason: command.publishReason,
            publishFormType: command.publishFormType,
            publishDescription: command.publishDescription,
          });

          if (!response) {
            throw new Error(
              `Template update failed for IsPublished. Request information: { ${command.formId}, ${command.isPublished} }`
            );
          }

          if (command.isPublished) {
            try {
              await publishEditLockPublishedEvent(command.formId);
            } catch (error) {
              logMessage.warn(
                `Failed to publish edit-lock published event for ${command.formId}: ${(error as Error).message}`
              );
            }
          }

          revalidatePath(`/form-builder/${command.formId}`, "layout");
          revalidatePath(`/form-builder/${command.formId}/published`, "page");
          revalidatePath("(gcforms)/[locale]/(form administration)/forms", "page");
          break;
        case UpdateTemplateAction.FormPurpose:
          response = await updateDbTemplate({
            action: UpdateTemplateAction.FormPurpose,
            formId: command.formId,
            formPurpose: command.formPurpose,
          });
          if (!response) {
            throw new Error(
              `Template update failed for FormPurpose. Request information: { ${command.formId}, ${command.formPurpose} }`
            );
          }

          return { formRecord: response };
        case UpdateTemplateAction.FormSaveAndResume:
          response = await updateDbTemplate({
            action: UpdateTemplateAction.FormSaveAndResume,
            formId: command.formId,
            saveAndResume: command.saveAndResume,
          });
          if (!response) {
            throw new Error(
              `Template update failed for FormSaveAndResume. Request information: { ${command.formId}, ${command.saveAndResume} }`
            );
          }

          return { formRecord: response };
        case UpdateTemplateAction.SecurityAttribute:
          response = await updateDbTemplate({
            action: UpdateTemplateAction.SecurityAttribute,
            formId: command.formId,
            securityAttribute: command.securityAttribute,
          });
          if (!response) {
            throw new Error(
              `Template update failed for SecurityAttribute. Request information: { ${command.formId}, ${command.securityAttribute} }`
            );
          }

          return { formRecord: response };
        case UpdateTemplateAction.ClosedData:
          if (command.closingDate && !isValidDateString(command.closingDate)) {
            throw new Error(
              `Invalid closing date. Request information: { ${command.formId}, ${command.closingDate} }`
            );
          }

          response = await updateDbTemplate({
            action: UpdateTemplateAction.ClosedData,
            formId: command.formId,
            closingDate: command.closingDate,
            closedDetails: command.closedDetails,
          });

          if (!response) {
            throw new Error(
              `Template update failed for ClosedData. Request information: { ${command.formId}, ${command.closingDate} }`
            );
          }

          return { formRecord: response };
        case UpdateTemplateAction.FormBranding:
          const formConfig = await getFormJSONConfig(command.formId);

          if (!formConfig) {
            throw new Error(
              `Template update failed for FormBranding. Request information: { ${command.formId} }`
            );
          }

          const updatedFormConfig: FormProperties = {
            ...formConfig,
            brand: command.formConfig.brand,
          };

          response = await updateDbTemplate({
            action: UpdateTemplateAction.FormBranding,
            formId: command.formId,
            formConfig: updatedFormConfig,
          });

          if (!response) {
            throw new Error(
              `Template update failed for FormBranding. Request information: { ${command.formId} }`
            );
          }

          return { formRecord: response };
        default:
          return { formRecord: null, error: "Invalid action" };
      }
    } catch (error) {
      if (error instanceof TemplateEditLockedError) {
        return { formRecord: null, error: "editLocked" };
      }
      hasError = error;
    }

    if (!hasError && command.redirectAfter) {
      redirect(command.redirectAfter);
    }

    return { formRecord: response, error: hasError ? (hasError as Error).message : undefined };
  }
);

export const updateTemplateUsers = AuthenticatedAction(
  async (
    session,
    {
      id: formID,
      users,
    }: {
      id: string;
      users: { id: string }[];
    }
  ): Promise<{
    success: boolean;
    error?: string;
  }> => {
    if (!users.length) {
      return { success: false, error: "mustHaveAtLeastOneUser" };
    }

    try {
      await assertTemplateEditLockIfEnabled({
        templateId: formID,
        userId: session.user.id,
      });
      const response = await syncAssignedUsersForTemplate(formID, users);
      if (!response) {
        throw new Error(`Template response was null. Request information: { ${formID}, ${users} }`);
      }

      return { success: true };
    } catch (error) {
      if (error instanceof TemplateEditLockedError) {
        return { success: false, error: "editLocked" };
      }
      return { success: false, error: (error as Error).message };
    }
  }
);

export const sendResponsesToVault = AuthenticatedAction(
  async (
    session,
    {
      id: formID,
    }: {
      id: string;
    }
  ): Promise<{
    success?: boolean;
    error?: string;
  }> => {
    try {
      await assertTemplateEditLockIfEnabled({
        templateId: formID,
        userId: session.user.id,
      });
      await removeDeliveryOption(formID);

      return {
        success: true,
      };
    } catch (error) {
      if (error instanceof TemplateEditLockedError) {
        return { success: false, error: "editLocked" };
      }
      return { success: false, error: (error as Error).message };
    }
  }
);

export const getTranslatedElementProperties = async (type: string) => {
  const { t: en } = await serverTranslation("form-builder", { lang: "en" });
  const { t: fr } = await serverTranslation("form-builder", { lang: "fr" });
  return {
    description: {
      en: en([`defaultElementDescription.${type}`, ""]),
      fr: fr([`defaultElementDescription.${type}`, ""]),
    },
    label: {
      en: en([`defaultElementLabel.${type}`, ""]),
      fr: fr([`defaultElementLabel.${type}`, ""]),
    },
  };
};

export const getTranslatedProperties = async (type: string) => {
  const { t: en } = await serverTranslation("form-builder", { lang: "en" });
  const { t: fr } = await serverTranslation("form-builder", { lang: "fr" });
  return {
    en: en(type),
    fr: fr(type),
  };
};

export const getTranslatedDynamicRowProperties = async () => {
  const { t: en } = await serverTranslation("form-builder", { lang: "en" });
  const { t: fr } = await serverTranslation("form-builder", { lang: "fr" });

  return {
    rowTitleEn: en("dynamicRow.defaultRowTitle"),
    rowTitleFr: fr("dynamicRow.defaultRowTitle"),
    addButtonTextEn: en("dynamicRow.defaultAddButtonText"),
    removeButtonTextEn: en("dynamicRow.defaultRemoveButtonText"),
    addButtonTextFr: fr("dynamicRow.defaultAddButtonText"),
    removeButtonTextFr: fr("dynamicRow.defaultRemoveButtonText"),
  };
};

export const loadBlockTemplate = async ({
  type,
}: {
  type: TemplateTypes;
}): Promise<{
  data?: [];
  error?: string;
}> => {
  try {
    if (!allowedTemplates.includes(type)) {
      throw new Error("Invalid template type");
    }
    const dir = "public/static/templates";
    const fileContents = await fs.readFile(dir + `/${type}.json`, "utf8");
    return { data: JSON.parse(fileContents) };
  } catch (error) {
    return { data: [], error: (error as Error).message };
  }
};

export const shareForm = AuthenticatedAction(
  async (
    session,
    {
      formId,
      emails,
      filename,
    }: {
      formId: string;
      emails: string[];
      filename: string;
    }
  ): Promise<{
    success?: boolean;
    error?: string;
  }> => {
    try {
      if (!emails || emails.length < 1 || !formId || !filename) {
        throw new Error("Malformed request");
      }

      const template = await getFullTemplateByID(formId);

      if (!template || !template.form) {
        throw new Error("Form not found");
      }

      const base64data = Buffer.from(JSON.stringify(template.form)).toString("base64");

      // Ensure valid email addresses
      const cleanedEmails = emails.filter((email) => isValidEmail(email));

      if (cleanedEmails.length < 1) {
        throw new Error("Invalid email addresses");
      }

      let cleanedFilename = slugify(filename);

      // Shorten file name to 50 characters
      if (cleanedFilename.length > 50) {
        cleanedFilename = cleanedFilename.substring(0, 50);
      }

      const HOST = await getOrigin();

      await sendDefaultEmail({
        to: emails,
        subject: "Form shared | Formulaire partagé",
        body: `
**${session.user.name} (${session.user.email}) has shared a form with you.**

To preview this form:
- **Step 1**:
  Save the attached JSON form file to your computer.
- **Step 2**:
  Go to [GC Forms](${HOST}). No account needed.
- **Step 3**:
  Select open a form file.

****

**${session.user.name} (${session.user.email}) a partagé un formulaire avec vous.**

Pour prévisualiser ce formulaire :
- **Étape 1 :**
  Enregistrer le fichier de formulaire JSON ci-joint sur votre ordinateur.
- **Étape 2 :**
  Aller sur [Formulaires GC](${HOST}). Aucun compte n'est nécessaire.
- **Étape 3 :**
  Sélectionner "Ouvrir un formulaire".`,
        attachments: [
          {
            fileName: `${cleanedFilename}.json`,
            base64EncodedFile: base64data,
          },
        ],
      });

      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
);

export async function getFormTemplate(id: string) {
  try {
    const formConfig = await getFormJSONConfig(id);
    return { formRecord: formConfig, error: null };
  } catch (_) {
    return { formRecord: null, error: "error" };
  }
}
