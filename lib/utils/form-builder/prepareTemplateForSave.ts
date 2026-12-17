import { type FormProperties } from "@lib/types";
import { resetReviewEndNextAction } from "@lib/groups/utils/resetReviewEndNextAction";
import { migrateTemplate } from "@lib/templates/schemaVersioning/migrateTemplate";
import { formHasGroups } from "@gcforms/core";
import { normalizeGroupsLayout } from "@lib/groups/utils/normalizeGroupsLayout";
import { autoFlowFormIfPossible } from "./autoFlowFormIfPossible";

/** Prepare the same candidate for saving and live validation. */
export const prepareTemplateForSave = (
  form: FormProperties,
  options: { logFailure?: boolean; templateId?: string } = {}
): FormProperties => {
  const candidate = structuredClone(form);
  if (Array.isArray(candidate.elements)) {
    for (const element of candidate.elements.flatMap((element) => [
      element,
      ...(element.properties.subElements ?? []),
    ])) {
      if (element.type === "richText") {
        // The shared element type requires titles, but the rich-text schema forbids them.
        Reflect.deleteProperty(element.properties, "titleEn");
        Reflect.deleteProperty(element.properties, "titleFr");
      }
    }
  }

  const normalized = autoFlowFormIfPossible({
    ...candidate,
    groupsLayout: normalizeGroupsLayout(candidate.groupsLayout),
    ...(formHasGroups(candidate) ? { groups: resetReviewEndNextAction(candidate.groups!) } : {}),
  });
  return migrateTemplate(normalized, options);
};
