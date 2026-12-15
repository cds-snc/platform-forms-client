import { formCache } from "@/lib/template/formCache";
import { prisma, prismaErrors } from "@gcforms/database";
import { PublicFormRecord } from "@gcforms/types";
import {
  mapTemplateToPublicFormRecord,
  parseTemplate,
  templateRecordInclude,
} from "../../../builder/lib/templates/internal";
import { logMessage } from "../logger";

import { authorization } from "@lib/privileges";

/**
 * Get a form template by ID (only includes public information but does not require any permission)
 * @param formID ID of form template
 * @returns PublicFormRecord
 */
export async function getPublicTemplateByID(
  formID: string,
): Promise<PublicFormRecord | null> {
  try {
    let allowDraft = false;
    await authorization
      .canViewForm(formID)
      .then(() => {
        allowDraft = true;
      })
      .catch(() => {
        allowDraft = false;
      });

    if (formCache.cacheAvailable && !allowDraft) {
      // This value will always be the latest if it exists because
      // the cache is invalidated on change of a template
      const cachedValue = await formCache.check(formID);
      if (cachedValue) {
        if (allowDraft || cachedValue.isPublished) {
          return cachedValue;
        }
        logMessage.info(
          `cached value is :${cachedValue.isPublished} and allowDraft is :${allowDraft}`,
        );
      }
    }

    const template = await prisma.template
      .findUnique({
        where: {
          id: formID,
        },
        include: templateRecordInclude,
      })
      .catch((e) => prismaErrors(e, null));

    // Short circuit the public record filtering if no form record is found or the form is marked as deleted (ttl != null)
    if (!template || template.ttl) return null;

    const selectedVersion = allowDraft
      ? (template.currentDraftVersion ??
        template.currentPublishedVersion ??
        null)
      : (template.currentPublishedVersion ?? null);

    if (selectedVersion === null) {
      return null;
    }

    const parsedTemplate = parseTemplate(template, {
      version: selectedVersion,
    });
    const publicFormRecord = mapTemplateToPublicFormRecord(parsedTemplate);

    if (formCache.cacheAvailable) formCache.set(formID, publicFormRecord);

    return publicFormRecord;
  } catch (e) {
    logMessage.error(e);
    return null;
  }
}
