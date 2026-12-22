export const ValidationErrorCode = {
  Required: "required",
  AllCheckboxesRequired: "all-checkboxes-required",
  InputTooLong: "input-too-long",
  MaxLength: "max-length",
  MaxWords: "max-words",
  MinValue: "min-value",
  MaxValue: "max-value",
  MinDigits: "min-digits",
  MaxDigits: "max-digits",
  InvalidEmail: "invalid-email",
  InvalidAlphanumeric: "invalid-alphanumeric",
  InvalidNumber: "invalid-number",
  InvalidDateFormat: "invalid-date-format",
  InvalidDate: "invalid-date",
  InvalidPhone: "invalid-phone",
  PatternMismatch: "pattern-mismatch",
  UnsafeRegex: "unsafe-regex",
  MismatchedType: "mismatched-type",
  InvalidFileType: "invalid-file-type",
  FileTooLarge: "file-too-large",
} as const;

// The application owns translation keys and presentation for these errors.
export type ValidationError =
  | { code: typeof ValidationErrorCode.Required }
  | { code: typeof ValidationErrorCode.AllCheckboxesRequired }
  | { code: typeof ValidationErrorCode.InputTooLong; count: number }
  | { code: typeof ValidationErrorCode.MaxLength; count: number }
  | { code: typeof ValidationErrorCode.MaxWords }
  | { code: typeof ValidationErrorCode.MinValue; min: number }
  | { code: typeof ValidationErrorCode.MaxValue; max: number }
  | { code: typeof ValidationErrorCode.MinDigits }
  | { code: typeof ValidationErrorCode.MaxDigits }
  | { code: typeof ValidationErrorCode.InvalidEmail }
  | { code: typeof ValidationErrorCode.InvalidAlphanumeric }
  | { code: typeof ValidationErrorCode.InvalidNumber }
  | { code: typeof ValidationErrorCode.InvalidDateFormat }
  | { code: typeof ValidationErrorCode.InvalidDate }
  | { code: typeof ValidationErrorCode.InvalidPhone }
  | { code: typeof ValidationErrorCode.PatternMismatch }
  | { code: typeof ValidationErrorCode.UnsafeRegex }
  | { code: typeof ValidationErrorCode.MismatchedType }
  | { code: typeof ValidationErrorCode.InvalidFileType }
  | { code: typeof ValidationErrorCode.FileTooLarge; maxSizeInMb: number };

export type AddressValidationError = {
  fields: {
    streetAddress: ValidationError | null;
    city: ValidationError | null;
    province: ValidationError | null;
    postalCode: ValidationError | null;
  };
};

// Address UI helpers consume the formatted shape, not core validation errors.
export type AddressDisplayError = {
  fields: { [Field in keyof AddressValidationError["fields"]]: string | null };
};

export type FieldValidationError = ValidationError | AddressValidationError | ValidationErrors[];

export type FieldValidationResult = FieldValidationError | null;

// Keys are question IDs, or subelement indexes within a repeating row.
// Repeating arrays retain their row positions, including empty rows.
export type ValidationErrors = {
  [key: string]: FieldValidationError;
};
