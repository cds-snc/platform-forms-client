"use server";

import { recordFormEngagement } from "@lib/formAnalytics";
import { logMessage } from "@lib/logger";
import { getPublicTemplateByID } from "@lib/templates/queries/getPublicTemplateByID";

export async function recordPublicFormEngagement(
  formId: string,
  event: "start" | "resume",
  isPreview: boolean
) {
  if (event !== "start" && event !== "resume") return;
  if (isPreview || process.env.APP_ENV === "test") return;

  try {
    const template = await getPublicTemplateByID(formId, "published");
    if (!template?.isPublished) return;

    await recordFormEngagement({ formId, event });
  } catch (error) {
    logMessage.error(
      `Could not record form ${event} analytics for form ${formId}: ${(error as Error).message}`
    );
  }
}
