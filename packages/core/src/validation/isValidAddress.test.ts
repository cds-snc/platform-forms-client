import { describe, it, expect } from "vitest";
import type { ValidationProperties } from "@gcforms/types";
import { isValidAddress } from "./isValidAddress";

describe("isValidAddress", () => {
  it("returns required error when value is missing and required is true", () => {
    const validator: ValidationProperties = { required: true };
    const result = isValidAddress(undefined, validator);
    expect(result).toEqual({ code: "required" });
  });

  it("returns per-field errors when any address subfield is empty", () => {
    const validator: ValidationProperties = { required: true };
    const value = JSON.stringify({
      streetAddress: "",
      city: "Ottawa",
      province: "ON",
      postalCode: "K1A0B1",
    });
    const result = isValidAddress(value, validator);
    expect(result).toEqual({
      fields: {
        streetAddress: { code: "required" },
        city: null,
        province: null,
        postalCode: null,
      },
    });
  });

  it("returns null for a valid address object when required is true", () => {
    const validator: ValidationProperties = { required: true };
    const value = JSON.stringify({
      streetAddress: "123 Main St",
      city: "Ottawa",
      province: "ON",
      postalCode: "K1A0B1",
    });
    const result = isValidAddress(value, validator);
    expect(result).toBeNull();
  });

  it("returns null when required is false even if fields are empty", () => {
    const validator: ValidationProperties = { required: false };
    const value = JSON.stringify({
      streetAddress: "",
      city: "",
      province: "",
      postalCode: "",
    });
    const result = isValidAddress(value, validator);
    expect(result).toBeNull();
  });

  it("rejects invalid JSON as a mismatched response", () => {
    const validator: ValidationProperties = { required: true };
    const value = "not a json string";
    const result = isValidAddress(value, validator);
    expect(result).toEqual({ code: "mismatched-type" });
  });
});
