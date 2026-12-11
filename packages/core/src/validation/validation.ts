import { ValidationErrorCode } from "./validationErrorTypes";
import {
  Responses,
  FormElement,
  FormElementTypes,
  ValidationProperties,
  FileInputResponse,
} from "@gcforms/types";

import { isInputTooLong, inputLengthOverLimit, isWordCountTooHigh } from "./text";
import { isValidDate } from "./date";
import { getRegexByType, isValidRegex } from "./regex";
import { isFileExtensionValid, isIndividualFileSizeValid, MAX_FILE_SIZE } from "./file";
import { isSafeRegex } from "./regex";
import { isNumberInput } from "../utils/isNumberInput";
import { isValidAddress } from "./isValidAddress";
import type { FieldValidationResult, ValidationErrors } from "./validationErrorTypes";
import { isResponseShapeValid, parseResponseObject } from "./responseShape";

// Number.MAX_SAFE_INTEGER (9,007,199,254,740,991) has 16 digits — the largest integer JS
// can represent exactly. This hard cap (independent of any form-configured maxDigits) keeps
// every accepted NumberInput value exactly representable, regardless of how it was submitted.
export const MAX_NUMBER_INPUT_DIGITS = 15;

export const isFieldResponseValid = (
  value: unknown,
  formElement: FormElement
): FieldValidationResult => {
  // Note that this will ignore a file upload since the value is an object. We could check the
  // file's file name length but this is probably not necessary since OS's have a filename limit.
  if (isInputTooLong(value as string)) {
    return { code: ValidationErrorCode.InputTooLong, count: inputLengthOverLimit(value as string) };
  }

  if (!isResponseShapeValid(value, formElement)) {
    return {
      code:
        formElement.type === FormElementTypes.formattedDate
          ? ValidationErrorCode.InvalidDate
          : ValidationErrorCode.MismatchedType,
    };
  }

  const componentType = formElement.type;
  const validator: ValidationProperties = formElement.properties.validation || { required: false };

  switch (componentType) {
    case FormElementTypes.textField:
    case FormElementTypes.numberInput: {
      // Required check first
      const typedValue = String(value ?? "").trim();
      if (validator.required && !typedValue) return { code: ValidationErrorCode.Required };

      // Handle NumberInput validation with backwards compatibility
      // for legacy number inputs that were stored as text fields
      // with validation.type "number"
      if (isNumberInput(formElement)) {
        // Number validation
        let currentRegex = getRegexByType("number");

        // Check if negative numbers are allowed.
        if (formElement.properties.allowNegativeNumbers) {
          currentRegex = getRegexByType("canBeNegativeNumber");
        }

        // Apply number validation
        if (currentRegex && currentRegex.regex) {
          const regex = new RegExp(currentRegex.regex);
          if (typedValue && !regex.test(typedValue)) {
            return currentRegex.error;
          }
        }

        if (typedValue) {
          const numericValue = Number(typedValue);

          // The number regex permits inputs like ".", ",", or whitespace which parse to NaN.
          // Treat any non-empty value that fails to parse as a number as invalid so it cannot
          // bypass the min/max checks below.
          if (Number.isNaN(numericValue)) {
            return currentRegex ? currentRegex.error : { code: ValidationErrorCode.InvalidNumber };
          }

          // MinValue and Max Value validation
          if (validator.minValue != null && numericValue < validator.minValue) {
            return { code: ValidationErrorCode.MinValue, min: validator.minValue };
          }

          if (validator.maxValue != null && numericValue > validator.maxValue) {
            return { code: ValidationErrorCode.MaxValue, max: validator.maxValue };
          }

          // minDigits and maxDigits validation
          const digitCount = typedValue.replace(/[^\d]/g, "").length;
          if (validator.minDigits && digitCount < validator.minDigits) {
            return { code: ValidationErrorCode.MinDigits };
          }

          if (validator.maxDigits && digitCount > validator.maxDigits) {
            return { code: ValidationErrorCode.MaxDigits };
          }

          // Hard cap, independent of any form-configured maxDigits
          if (digitCount > MAX_NUMBER_INPUT_DIGITS) {
            return { code: ValidationErrorCode.MaxDigits };
          }
        }

        break;
      }

      if (validator.type === "custom" && validator.regex && !isValidRegex(validator.regex)) {
        return { code: ValidationErrorCode.UnsafeRegex };
      }
      const currentRegex = getRegexByType(validator.type, validator.regex);

      if (validator.type && currentRegex && currentRegex.regex) {
        // Check regex for safety before using it.
        if (!isSafeRegex(currentRegex.regex.source)) {
          return { code: ValidationErrorCode.UnsafeRegex };
        }

        // Check for different types of fields, email, date, custom etc
        const regex = new RegExp(currentRegex.regex);
        if (typedValue && !regex.test(typedValue)) {
          return currentRegex.error;
        }
      }

      if (validator.maxLength && String(value ?? "").length > validator.maxLength) {
        return {
          code: ValidationErrorCode.MaxLength,
          count: (value as string).length - validator.maxLength,
        };
      }

      break;
    }
    case FormElementTypes.textArea: {
      const typedValue = String(value ?? "").trim();
      if (validator.required && !typedValue) return { code: ValidationErrorCode.Required };
      if (validator.maxWords && isWordCountTooHigh(String(value), validator.maxWords)) {
        return { code: ValidationErrorCode.MaxWords };
      }
      if (validator.maxLength && String(value ?? "").length > validator.maxLength) {
        return {
          code: ValidationErrorCode.MaxLength,
          count: (value as string).length - validator.maxLength,
        };
      }
      break;
    }
    case FormElementTypes.checkbox: {
      if (validator.required) {
        if (
          validator.all &&
          (value === undefined ||
            !Array.isArray(value) ||
            (value as Array<string>).length != formElement.properties.choices?.length)
        ) {
          return { code: ValidationErrorCode.AllCheckboxesRequired };
        } else {
          if (value === undefined || !Array.isArray(value) || !(value as Array<string>).length) {
            return { code: ValidationErrorCode.Required };
          }
        }
      }
      break;
    }
    case FormElementTypes.radio:
    case FormElementTypes.starRating:
    case FormElementTypes.dropdown: {
      if (validator.required && (value === undefined || value === null || value === "")) {
        return { code: ValidationErrorCode.Required };
      }
      break;
    }
    case FormElementTypes.combobox: {
      const trimmedValue = String(value ?? "").trim();
      if (validator.required && trimmedValue === "") {
        return { code: ValidationErrorCode.Required };
      }
      break;
    }
    case FormElementTypes.fileInput: {
      const fileInputResponse = value as FileInputResponse;

      if (
        validator.required &&
        (!fileInputResponse || !fileInputResponse.name || !fileInputResponse.size)
      ) {
        return { code: ValidationErrorCode.Required };
      }

      if (fileInputResponse?.name && !isFileExtensionValid(fileInputResponse.name))
        return { code: ValidationErrorCode.InvalidFileType };

      // Check file size client-side
      if (fileInputResponse?.size && !isIndividualFileSizeValid(fileInputResponse.size)) {
        return { code: ValidationErrorCode.FileTooLarge, maxSizeInMb: MAX_FILE_SIZE / 1024 / 1024 };
      }

      break;
    }
    case FormElementTypes.formattedDate: {
      if (validator.required && !value) {
        return { code: ValidationErrorCode.Required };
      }

      if (value && !isValidDate(parseResponseObject(value))) {
        return { code: ValidationErrorCode.InvalidDate };
      }

      break;
    }
    case FormElementTypes.addressComplete: {
      const error = isValidAddress(value, validator);
      if (error) return error;
      break;
    }
    case FormElementTypes.dynamicRow: {
      if (value === undefined || value === null || value === "") {
        return validator.required ? { code: ValidationErrorCode.Required } : null;
      }
      // deterministic switch to return an error object or not
      // required because returning any object (including nulls) blocks the submit action
      let dynamicRowHasErrors = false;

      const groupErrors = (value as Array<Responses>).map((row) => {
        const rowErrors: ValidationErrors = {};

        (formElement.properties.subElements || []).forEach((subElement, index) => {
          if (subElement.properties.validation) {
            const validationError = isFieldResponseValid(row[index], subElement);

            if (validationError !== null) {
              rowErrors[index] = validationError;
              dynamicRowHasErrors = true;
            }
          }
        });

        return rowErrors;
      });

      if (dynamicRowHasErrors) {
        return groupErrors;
      }

      break;
    }
    case FormElementTypes.richText:
      break;
    default:
      throw new Error(`Validation for component ${componentType} is not handled`);
  }
  return null;
};
