// The application owns translation keys and presentation for these errors.
export type ValidationError =
  | { code: "required" }
  | { code: "all-checkboxes-required" }
  | { code: "input-too-long"; count: number }
  | { code: "max-length"; count: number }
  | { code: "max-words" }
  | { code: "min-value"; min: number }
  | { code: "max-value"; max: number }
  | { code: "min-digits" }
  | { code: "max-digits" }
  | { code: "invalid-email" }
  | { code: "invalid-alphanumeric" }
  | { code: "invalid-number" }
  | { code: "invalid-date-format" }
  | { code: "invalid-date" }
  | { code: "invalid-phone" }
  | { code: "pattern-mismatch" }
  | { code: "unsafe-regex" }
  | { code: "mismatched-type" }
  | { code: "invalid-file-type" }
  | { code: "file-too-large"; maxSizeInMb: number };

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
