import { validateVisibleElements } from "@gcforms/core";
import type { PublicFormRecord, Responses } from "@gcforms/types";

export function getErrorMessages(error: unknown): string[] {
  if (typeof error === "string") return [error];
  if (Array.isArray(error)) return error.flatMap(getErrorMessages);
  if (error && typeof error === "object") {
    return Object.values(error).flatMap(getErrorMessages);
  }
  return [];
}

export function validateForm(
  formRecord: PublicFormRecord,
  values: Responses,
  currentGroup = "",
  t: (key: string, options?: Record<string, unknown>) => string = (key) => key,
) {
  const { errors, visibility } = validateVisibleElements(
    { ...values, currentGroup },
    { formRecord },
  );

  return {
    errors: translateErrors(errors, t) as Record<string, unknown>,
    visibleElementIds: new Set(
      [...visibility].filter(([, visible]) => visible).map(([id]) => id),
    ),
  };
}

const validationErrorKeys: Record<string, string> = {
  required: "input-validation.required",
  "all-checkboxes-required": "input-validation.all-checkboxes-required",
  "input-too-long": "input-validation.too-many-characters",
  "max-length": "input-validation.too-many-characters",
  "min-value": "input-validation.too-small",
  "max-value": "input-validation.too-large",
  "min-digits": "input-validation.too-few-digits",
  "max-digits": "input-validation.too-many-digits",
  "invalid-email": "input-validation.email",
  "invalid-alphanumeric": "input-validation.alphanumeric",
  "invalid-number": "input-validation.number",
  "invalid-date-format": "input-validation.date",
  "invalid-date": "input-validation.date-invalid",
  "invalid-phone": "input-validation.phone",
  "pattern-mismatch": "input-validation.regex",
  "unsafe-regex": "input-validation.invalidRegex",
  "mismatched-type": "input-validation.mismatched-type",
  "invalid-file-type": "input-validation.file-type-invalid",
  "file-too-large": "input-validation.file-size-too-large.message",
};

function translateErrors(
  value: unknown,
  t: (key: string, options?: Record<string, unknown>) => string,
): unknown {
  if (Array.isArray(value))
    return value.map((item) => translateErrors(item, t));
  if (value && typeof value === "object") {
    if ("code" in value && typeof value.code === "string") {
      const key = validationErrorKeys[value.code];
      return key
        ? t(key, value as Record<string, unknown>)
        : t("input-validation.mismatched-type");
    }
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        translateErrors(child, t),
      ]),
    );
  }
  return value;
}
