import type { FormElement } from "@gcforms/types";
import { isFieldResponseValid } from "./validation";
import { hasValue, valueMatchesType } from "./valueMatchesType";

export const validateFieldResponse = (value: unknown, element: FormElement) => {
  const ruleError = element.properties.validation ? isFieldResponseValid(value, element) : null;
  const typeMismatch = hasValue(value) ? valueMatchesType(value, element.type, element) : undefined;

  return { error: ruleError ?? typeMismatch?.error ?? null, ruleError, typeMismatch };
};
