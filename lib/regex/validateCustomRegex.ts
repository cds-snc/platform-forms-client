import { isSafeRegex, isValidRegex } from "@gcforms/core";
import { FormElement } from "../types";

export const getInvalidCustomRegex = (elements: FormElement[]) => {
  for (const [elementIndex, element] of elements.entries()) {
    if (element.properties.validation?.type === "custom" && element.properties.validation.regex) {
      const regex = element.properties.validation.regex;

      if (!isValidRegex(regex) || !isSafeRegex(regex)) {
        return { value: regex, elementIndex };
      }
    }
  }

  return undefined;
};
