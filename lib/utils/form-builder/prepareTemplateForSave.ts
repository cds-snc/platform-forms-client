import { type FormProperties } from "@lib/types";
import { resetReviewEndNextAction } from "@lib/groups/utils/resetReviewEndNextAction";
import { migrateTemplate } from "@lib/templates/schemaVersioning/migrateTemplate";
import { formHasGroups } from "@gcforms/core";
import { normalizeGroupsLayout } from "@lib/groups/utils/normalizeGroupsLayout";
import { autoFlowFormIfPossible } from "./autoFlowFormIfPossible";

/** Prepare the same candidate for saving and live validation without modifying editor state. */
export const prepareTemplateForSave = (
  form: FormProperties,
  options: { logFailure?: boolean; templateId?: string } = {}
): FormProperties => {
  const candidate = structuredClone(form);
  const normalized = autoFlowFormIfPossible({
    ...candidate,
    groupsLayout: normalizeGroupsLayout(candidate.groupsLayout),
    ...(formHasGroups(candidate) ? { groups: resetReviewEndNextAction(candidate.groups!) } : {}),
  });
  return migrateTemplate(normalized, options);
};
