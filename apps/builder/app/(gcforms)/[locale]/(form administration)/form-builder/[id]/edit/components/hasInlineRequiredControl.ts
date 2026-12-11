import type { ElementOption } from "@lib/types/form-builder-types";

const fieldTypesWithInlineRequiredControl = new Set<ElementOption["id"]>([
  "textField",
  "textArea",
  "fileInput",
  "starRating",
  "combobox",
  "email",
  "phone",
  "date",
  "formattedDate",
  "number",
  "attestation",
  "addressComplete",
]);

const choiceTypesWithInlineRequiredControl = new Set<ElementOption["id"]>([
  "radio",
  "checkbox",
  "dropdown",
]);

export const hasInlineRequiredControl = (
  selectedId: ElementOption["id"],
  elIndex: number
): boolean =>
  fieldTypesWithInlineRequiredControl.has(selectedId) ||
  (elIndex === -1 && choiceTypesWithInlineRequiredControl.has(selectedId));
