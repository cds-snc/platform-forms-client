import { ValidationProperties } from "@gcforms/types";
import type {
  AddressDisplayError,
  AddressValidationError,
  ValidationError,
} from "./validationErrorTypes";
import { isAddressResponse, parseResponseObject } from "./responseShape";

export const isValidAddress = (
  value: unknown,
  validator: ValidationProperties
): ValidationError | AddressValidationError | null => {
  if (value === undefined || value === null || value === "") {
    return validator.required ? { code: "required" } : null;
  }

  const parsed = parseResponseObject(value);
  if (!isAddressResponse(parsed)) return { code: "mismatched-type" };
  if (!validator.required) return null;

  const street = (parsed.streetAddress ?? "").trim();
  const city = (parsed.city ?? "").trim();
  const province = (parsed.province ?? "").trim();
  const postal = (parsed.postalCode ?? "").trim();
  const fields: AddressValidationError["fields"] = {
    streetAddress: street ? null : { code: "required" },
    city: city ? null : { code: "required" },
    province: province ? null : { code: "required" },
    postalCode: postal ? null : { code: "required" },
  };

  if (Object.values(fields).some(Boolean)) {
    return { fields };
  }

  return null;
};

export const isValidAddressSubFieldInvalid = (error: unknown, fieldKey: string): boolean => {
  if (!error) return false;
  if (typeof error === "string") return true;
  if (
    typeof error === "object" &&
    error !== null &&
    "fields" in (error as Record<string, unknown>)
  ) {
    const obj = error as AddressDisplayError;
    if (!obj.fields || typeof obj.fields !== "object" || obj.fields === null) return false;
    const fields = obj.fields as Record<string, string | null>;
    return Boolean(fields[fieldKey]);
  }
  return false;
};

export const getAddressSubFieldError = (error: unknown, fieldKey: string): string | null => {
  if (!error) return null;
  if (typeof error === "string") return error;
  if (
    typeof error === "object" &&
    error !== null &&
    "fields" in (error as Record<string, unknown>)
  ) {
    const obj = error as AddressDisplayError;
    if (!obj.fields || typeof obj.fields !== "object" || obj.fields === null) return null;
    const fields = obj.fields as Record<string, string | null>;
    return fields[fieldKey] || null;
  }
  return null;
};
