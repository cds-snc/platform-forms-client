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

type Translate = (key: string, options?: Record<string, unknown>) => string;

const validationErrorKeys = {
  required: "input-validation.required",
  "all-checkboxes-required": "input-validation.all-checkboxes-required",
  "input-too-long": "input-validation.too-many-characters",
  "max-length": "formElements.characterCount.exceeded",
  "max-words": "input-validation.too-many-words",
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
  "file-too-large": "input-validation.file-size-too-large",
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

// Format error messages before they enter Formik's state so inline field errors and error
// summary have consistent content.
export const formatErrors = (
  errors: ValidationErrors,
  elements: FormElement[],
  language: Language,
  t: Translate
): Responses => {
  const formatMessage = (error: ValidationError, element: FormElement, entryNumber?: number) =>
    formatFieldError(error, element, language, t, entryNumber);

  const translateError = (error: ValidationError) => translateValidationError(error, language, t);

  const formatElementError = (
    error: FieldValidationError,
    element: FormElement,
    entryNumber?: number
  ): Responses[string] => {
    if (Array.isArray(error)) {
      return error.map((row, rowIndex) => {
        const formattedRow: Record<string, unknown> = { ...row };
        element.properties.subElements?.forEach((subElement, index) => {
          if (index in row) {
            formattedRow[index] = formatElementError(row[index], subElement, rowIndex + 1);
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
        if (fieldError?.code === "required") {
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
        } else if (fieldError) {
          fields[fieldKey] = formatInvalidError(
            translateError(fieldError),
            getAddressFieldLabel(fieldKey, language)
          );
        }
      }
      return { fields };
    }
    return formatMessage(error, element, entryNumber);
  };

  const formatted: Responses = { ...errors };
  for (const element of elements) {
    if (element.id in formatted) {
      formatted[element.id] = formatElementError(errors[element.id], element);
    }
  }
  return formatted;
};

const translateValidationError = (
  error: ValidationError,
  language: Language,
  t: Translate
): string => {
  const key = validationErrorKeys[error.code];
  switch (error.code) {
    case "input-too-long":
      return (
        t(key, { lng: language }) +
        " " +
        t("formElements.characterCount.exceeded", { count: error.count, lng: language })
      );
    case "max-length":
      return t(key, { count: error.count, lng: language });
    case "min-value":
      return t(key, { min: String(error.min), lng: language });
    case "max-value":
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
  if (error.code === "required" || error.code === "all-checkboxes-required") {
    return getRequiredErrorMessage(element, language, t, entryNumber);
  }

  return formatInvalidError(
    translateValidationError(error, language, t),
    language === "fr" ? element.properties.titleFr : element.properties.titleEn
  );
};
