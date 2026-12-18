import { FormElement, FormElementTypes } from "@gcforms/types";
import { isNumberInput } from "../utils/isNumberInput";

type AddressResponse = Partial<
  Record<"streetAddress" | "city" | "province" | "postalCode" | "country", string>
>;

export const isResponseObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const parseResponseObject = (value: unknown): Record<string, unknown> | undefined => {
  if (typeof value !== "string") return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return isResponseObject(parsed) ? parsed : undefined;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return undefined;
  }
};

export const isAddressResponse = (value: unknown): value is AddressResponse =>
  isResponseObject(value) &&
  ["streetAddress", "city", "province", "postalCode", "country"].every(
    (key) => value[key] === undefined || typeof value[key] === "string"
  );

// Missing answers are handled by required rules, not by shape checks
export const isResponseShapeValid = (value: unknown, element: FormElement): boolean => {
  if (value === undefined || value === null || value === "") return true;

  switch (element.type) {
    case FormElementTypes.richText:
      return true;
    case FormElementTypes.formattedDate: {
      const date = parseResponseObject(value);
      // Partial dates and null parts (JSON-encoded NaN from typing) are ordinary invalid dates
      return (
        !!date &&
        ["YYYY", "MM", "DD"].every(
          (key) => date[key] === undefined || date[key] === null || typeof date[key] === "number"
        )
      );
    }
    case FormElementTypes.addressComplete:
      return isAddressResponse(parseResponseObject(value));
    case FormElementTypes.fileInput:
      return (
        isResponseObject(value) &&
        ((value.name === null && value.size === null) ||
          (typeof value.name === "string" &&
            typeof value.size === "number" &&
            Number.isFinite(value.size) &&
            value.size >= 0))
      );
    case FormElementTypes.checkbox:
      return Array.isArray(value) && value.every((choice) => typeof choice === "string");
    case FormElementTypes.dynamicRow:
      return Array.isArray(value) && value.every(isResponseObject);
    default:
      return (
        typeof value === "string" ||
        (isNumberInput(element) && typeof value === "number" && Number.isFinite(value))
      );
  }
};

export const hasMalformedResponse = (value: unknown, element: FormElement): boolean => {
  if (!isResponseShapeValid(value, element)) return true;
  if (element.type !== FormElementTypes.dynamicRow || !Array.isArray(value)) return false;

  return value.some((row) =>
    (element.properties.subElements || []).some((subElement, index) =>
      hasMalformedResponse(row[index], subElement)
    )
  );
};
