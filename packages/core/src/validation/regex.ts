import { ValidationErrorCode } from "./validationErrorTypes";
import { checkSync } from "recheck";
import type { ValidationError } from "./validationErrorTypes";

export const isSafeRegex = (pattern: string): boolean => {
  if (!pattern) return true;

  const result = checkSync(pattern, "", { timeout: 1000 });
  return result.status === "safe";
};

export const isValidRegex = (pattern: string): boolean => {
  if (!pattern) return true;
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
};

/**
 * getRegexByType [private] defines a mapping between the types of fields that need to be validated
 * Also defines the structured error returned when a value does not match.
 */
export const getRegexByType = (type: string | undefined, regex?: string) => {
  interface RegexProps {
    [key: string]: {
      regex: RegExp | null;
      error: ValidationError;
    };
  }

  const REGEX_CONFIG: RegexProps = {
    email: {
      regex: /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.([a-zA-Z0-9-]{2,}))+$/,
      error: { code: ValidationErrorCode.InvalidEmail },
    },
    alphanumeric: {
      regex: /^[A-Za-z0-9\s]+$/,
      error: { code: ValidationErrorCode.InvalidAlphanumeric },
    },
    text: {
      regex: /[^\n]/,
      error: { code: ValidationErrorCode.PatternMismatch },
    },
    name: {
      regex: null,
      error: { code: ValidationErrorCode.PatternMismatch },
    },
    number: {
      regex: /^[\d., ]+$/,
      error: { code: ValidationErrorCode.InvalidNumber },
    },
    canBeNegativeNumber: {
      regex: /^-?[\d., ]+$/,
      error: { code: ValidationErrorCode.InvalidNumber },
    },
    date: {
      regex: /^(0[1-9]|1[0-2])\/(0[1-9]|1\d|2\d|3[01])\/(19|20)\d{2}$/, //mm/dd/yyyy
      error: { code: ValidationErrorCode.InvalidDateFormat },
    },
    phone: {
      regex: /^(\+?(\d{1,3}))?[-. (]*(\d{3})[-. )]*(\d{3})[-. ]*(\d{4})(?: *x(\d+))?$/, // +125468464178
      error: { code: ValidationErrorCode.InvalidPhone },
    },
  };
  if (type === "custom") {
    return {
      regex: regex ? new RegExp(regex) : null,
      error: { code: ValidationErrorCode.PatternMismatch } satisfies ValidationError,
    };
  }
  return type ? REGEX_CONFIG[type] : null;
};
