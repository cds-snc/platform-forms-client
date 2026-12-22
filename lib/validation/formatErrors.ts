import { FormElement, FormElementTypes, Language, Responses } from "@gcforms/types";
import type {
  AddressDisplayError,
  FieldValidationError,
  ValidationError,
  ValidationErrors,
} from "@gcforms/core";
import { truncateString } from "@lib/client/clientHelpers";
import { formatInvalidError } from "./formatInvalidError";
import { getAddressFieldLabel } from "@clientComponents/forms/AddressComplete/utils";
import { ValidationErrorCode } from "@gcforms/core";

type Translate = (key: string, options?: Record<string, unknown>) => string;

const validationErrorKeys = {
  [ValidationErrorCode.Required]: "input-validation.required",
  [ValidationErrorCode.AllCheckboxesRequired]: "input-validation.all-checkboxes-required",
  [ValidationErrorCode.InputTooLong]: "input-validation.too-many-characters",
  [ValidationErrorCode.MaxLength]: "formElements.characterCount.exceeded",
  [ValidationErrorCode.MaxWords]: "input-validation.too-many-words",
  [ValidationErrorCode.MinValue]: "input-validation.too-small",
  [ValidationErrorCode.MaxValue]: "input-validation.too-large",
  [ValidationErrorCode.MinDigits]: "input-validation.too-few-digits",
  [ValidationErrorCode.MaxDigits]: "input-validation.too-many-digits",
  [ValidationErrorCode.InvalidEmail]: "input-validation.email",
  [ValidationErrorCode.InvalidAlphanumeric]: "input-validation.alphanumeric",
  [ValidationErrorCode.InvalidNumber]: "input-validation.number",
  [ValidationErrorCode.InvalidDateFormat]: "input-validation.date",
  [ValidationErrorCode.InvalidDate]: "input-validation.date-invalid",
  [ValidationErrorCode.InvalidPhone]: "input-validation.phone",
  [ValidationErrorCode.PatternMismatch]: "input-validation.regex",
  [ValidationErrorCode.UnsafeRegex]: "input-validation.invalidRegex",
  [ValidationErrorCode.MismatchedType]: "input-validation.mismatched-type",
  [ValidationErrorCode.InvalidFileType]: "input-validation.file-type-invalid",
  [ValidationErrorCode.FileTooLarge]: "input-validation.file-size-too-large",
} satisfies Record<ValidationError["code"], string>;

export const getRequiredErrorMessage = (
  element: FormElement,
  language: Language,
  t: Translate,
  entryNumber?: number
): string => {
  const title = truncateString(
    language === "fr" ? element.properties.titleFr : element.properties.titleEn
  );
  const question = getEntryQuestion(title, language, t, entryNumber);
  let key = "default";
  if (element.properties.validation?.all === true) {
    key = "check-all";
  } else {
    switch (element.type) {
      case FormElementTypes.checkbox:
        key = "checkbox";
        break;
      case FormElementTypes.dropdown:
        key = "select";
        break;
      case FormElementTypes.fileInput:
        key = "file-input";
        break;
      case FormElementTypes.formattedDate:
        key = "date-invalid";
        break;
    }
  }
  return t(`input-validation.error-list.${key}`, {
    question,
    lng: language,
    interpolation: { escapeValue: false },
  });
};

export const getEntryQuestion = (
  question: string,
  language: Language,
  t: Translate,
  entryNumber?: number
): string =>
  entryNumber === undefined
    ? question
    : t("input-validation.error-list.entry-question", {
        count: entryNumber,
        question,
        lng: language,
        interpolation: { escapeValue: false },
      });

// Format core errors once so inline fields and the error summary use the same content.
export const formatErrors = (
  errors: ValidationErrors,
  elements: FormElement[],
  language: Language,
  t: Translate
): Responses => {
  const formatted: Responses = { ...errors };
  for (const element of elements) {
    if (element.id in formatted) {
      formatted[element.id] = formatElementError(errors[element.id], element, language, t);
    }
  }
  return formatted;
};

export const formatElementError = (
  error: FieldValidationError,
  element: FormElement,
  language: Language,
  t: Translate,
  entryNumber?: number
): Responses[string] => {
  if (Array.isArray(error)) {
    return error.map((row, rowIndex) => {
      const formattedRow: Record<string, unknown> = { ...row };
      element.properties.subElements?.forEach((subElement, index) => {
        if (index in row) {
          formattedRow[index] = formatElementError(
            row[index],
            subElement,
            language,
            t,
            rowIndex + 1
          );
        }
      });
      return formattedRow;
    });
  }

  if ("fields" in error) {
    const fields: AddressDisplayError["fields"] = {
      streetAddress: null,
      city: null,
      province: null,
      postalCode: null,
    };
    for (const fieldKey of Object.keys(fields) as Array<keyof typeof fields>) {
      const fieldError = error.fields[fieldKey];
      if (!fieldError) continue;
      if (fieldError.code === ValidationErrorCode.Required) {
        fields[fieldKey] = t("input-validation.error-list.default", {
          question: getEntryQuestion(
            getAddressFieldLabel(fieldKey, language),
            language,
            t,
            entryNumber
          ),
          lng: language,
          interpolation: { escapeValue: false },
        });
      } else {
        fields[fieldKey] = formatInvalidError(
          translateValidationError(fieldError, language, t),
          getAddressFieldLabel(fieldKey, language)
        );
      }
    }
    return { fields };
  }

  return formatFieldError(error, element, language, t, entryNumber);
};

const translateValidationError = (
  error: ValidationError,
  language: Language,
  t: Translate
): string => {
  const key = validationErrorKeys[error.code];
  switch (error.code) {
    case ValidationErrorCode.InputTooLong:
      return (
        t(key, { lng: language }) +
        " " +
        t("formElements.characterCount.exceeded", { count: error.count, lng: language })
      );
    case ValidationErrorCode.MaxLength:
      return t(key, { count: error.count, lng: language });
    case ValidationErrorCode.MinValue:
      return t(key, { min: String(error.min), lng: language });
    case ValidationErrorCode.MaxValue:
      return t(key, { max: String(error.max), lng: language });
    default:
      return t(key, { lng: language });
  }
};

export const formatFieldError = (
  error: ValidationError,
  element: FormElement,
  language: Language,
  t: Translate,
  entryNumber?: number
): string => {
  if (
    error.code === ValidationErrorCode.Required ||
    error.code === ValidationErrorCode.AllCheckboxesRequired
  ) {
    return getRequiredErrorMessage(element, language, t, entryNumber);
  }

  return formatInvalidError(
    translateValidationError(error, language, t),
    language === "fr" ? element.properties.titleFr : element.properties.titleEn
  );
};
