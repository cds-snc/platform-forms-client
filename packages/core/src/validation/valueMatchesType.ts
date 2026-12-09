import { ValidationErrorCode } from "./validationErrorTypes";
import { FormElement, FormElementTypes, Responses } from "@gcforms/types";
import { isValidDate } from "../validation/date";
import { isValidEmail } from "../validation/isValidEmail";
import { isFileExtensionValid } from "../validation/file";
import type { ValidationError } from "./validationErrorTypes";
import { isResponseShapeValid, parseResponseObject } from "./responseShape";

export type SubElementTypeMismatch = {
  rowIndex: number;
  responseKey: number;
  subElementId: number;
  type: FormElementTypes;
  value: unknown;
};

export type ElementTypeMismatch = {
  elementId: number;
  type: FormElementTypes;
  value: unknown;
};

export type ValueMatchErrors = Record<string, SubElementTypeMismatch[] | ElementTypeMismatch>;

export const valueMatchesType = (
  value: unknown,
  type: string,
  formElement: FormElement
):
  | { error: ValidationError; details: SubElementTypeMismatch[] | ElementTypeMismatch }
  | undefined => {
  const result = valueMatches(value, type, formElement);
  const error: ValidationError = { code: ValidationErrorCode.MismatchedType };

  // Return sub-element mismatches (passes back results from dynamic rows)
  if (Array.isArray(result) && result.length > 0) {
    return { error, details: result };
  }

  // Return element mismatches
  if (result === false) {
    return {
      error,
      details: { type: formElement.type, elementId: formElement.id, value },
    };
  }
};

export const hasValue = (responseValue: unknown) => {
  return responseValue !== undefined && responseValue !== null && responseValue !== "";
};

// Helper function to check if value matches type, returns boolean
export const valueMatches = (
  value: unknown,
  type: string,
  formElement: FormElement
): boolean | SubElementTypeMismatch[] => {
  if (!hasValue(value)) {
    // We don't have a value to validate
    throw new Error("Invalid value");
  }
  if (!isResponseShapeValid(value, formElement)) return false;

  switch (type) {
    case FormElementTypes.formattedDate:
      if (value && isValidDate(parseResponseObject(value))) {
        return true;
      }
      return false;
    case FormElementTypes.textField:
      // Email validation
      if (formElement.properties.autoComplete === "email") {
        if (typeof value !== "string" || (value && !isValidEmail(value))) {
          return false;
        }
        return true;
      }

      // General text field validation
      if (typeof value === "string") {
        return true;
      }

      return false;
    case FormElementTypes.checkbox: {
      if (Array.isArray(value)) {
        return true;
      }
      return false;
    }
    case FormElementTypes.fileInput: {
      if (value !== null && typeof value === "object" && "name" in value && "size" in value) {
        const fileValue = value as { name: string; size: unknown; id: unknown };

        if (
          typeof fileValue.name === "string" &&
          fileValue.name &&
          !isFileExtensionValid(fileValue.name)
        ) {
          return false;
        }

        return true;
      }

      return false;
    }
    case FormElementTypes.dropdown:
    case FormElementTypes.radio: {
      if (typeof value === "string") {
        return true;
      }
      return false;
    }
    case FormElementTypes.dynamicRow: {
      if (!Array.isArray(value)) {
        return false;
      }

      const rowErrors = [];
      let rowCounter = 0;
      for (const row of value as Array<Responses>) {
        for (const [responseKey, responseValue] of Object.entries(row)) {
          if (
            formElement.properties.subElements &&
            formElement.properties.subElements[parseInt(responseKey)]
          ) {
            const subElement = formElement.properties.subElements[parseInt(responseKey)];

            if (!hasValue(responseValue)) {
              // We don't have a value to validate
              continue;
            }

            const result = valueMatches(responseValue, subElement.type, subElement);

            if (result === false || (Array.isArray(result) && result.length > 0)) {
              rowErrors.push({
                rowIndex: rowCounter,
                responseKey: parseInt(responseKey),
                subElementId: subElement.id,
                type: subElement.type,
                value: responseValue,
              });
            }
          }
        }

        rowCounter++;
      }

      if (rowErrors.length > 0) {
        return rowErrors;
      }

      return true;
    }
    default:
      if (typeof value === "string") {
        return true;
      }
  }

  return false;
};

/*
  Checks if ValueMatchErrors contains an error for the specified element type.

  Example ValueMatchErrors:

  {
    1: {
          "type": "fileInput",
          "elementId": 1,
          "value": {
            "id": "d07b19c6-3029-45cb-81d6-3f70437f4b2b",
            "name": "badfile.csv",
            "size": 7
          }
        }
        3: [
          {
            "rowIndex": 0,
            "responseKey": 1,
            "subElementId": 302,
            "type": "fileInput",
            "value": {
              "id": "e83e2451-d761-47f1-976d-9497673effde",
              "name": "badfile.csv",
              "size": 7
            }
          }
      ];
    }
*/
export const valuesMatchErrorContainsElementType = (
  errors: ValueMatchErrors,
  elementType: string
): boolean => {
  return Object.values(errors).some((error) => {
    if (Array.isArray(error)) {
      return error.some((detail) => detail.type === elementType);
    } else {
      return error.type === elementType;
    }
  });
};
