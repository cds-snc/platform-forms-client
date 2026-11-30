"use client";

import { createContext, useContext } from "react";
import { getIn, setIn, useFormikContext } from "formik";
import { isFieldResponseValid, type ValidationError } from "@gcforms/core";
import type { FormElement, Language, Responses } from "@gcforms/types";
import { formatFieldError, type FormErrors } from "@lib/validation/formatErrors";

// Only presentation context lives here. Formik owns the structured errors and its helpers
// remain unchanged; fields translate errors when rendering them.
export const FormErrorContext = createContext<
  | {
      elements: FormElement[];
      language: Language;
      t: Parameters<typeof formatFieldError>[3];
    }
  | undefined
>(undefined);

const getFieldElement = (elements: FormElement[], name: string) => {
  const [elementId, ...repeatingPath] = name.split(".");
  let element = elements.find((element) => String(element.id) === elementId);
  let entryNumber: number | undefined;

  // Each repeating level adds a row index and a subelement index, e.g. "12.0.1".
  if (repeatingPath.length % 2 !== 0) return undefined;
  for (let position = 0; position < repeatingPath.length; position += 2) {
    if (!element) return undefined;
    const rowIndex = repeatingPath[position];
    const subElementIndex = repeatingPath[position + 1];
    if (!/^\d+$/.test(rowIndex) || !/^\d+$/.test(subElementIndex)) return undefined;
    entryNumber = Number(rowIndex) + 1;
    element = element.properties.subElements?.[Number(subElementIndex)];
  }

  return element ? { element, entryNumber } : undefined;
};

export const useFieldError = (name: string) => {
  const context = useContext(FormErrorContext);
  const { errors, setFormikState } = useFormikContext<Responses>();
  const storedError: FormErrors[string] = getIn(errors, name);
  const issue: ValidationError | undefined =
    storedError && typeof storedError === "object" && "code" in storedError
      ? storedError
      : undefined;
  const field = context ? getFieldElement(context.elements, name) : undefined;

  let error: Responses[string] | undefined;
  if (storedError !== undefined) {
    if (typeof storedError === "string") {
      error = storedError;
    } else {
      if (!context || !field) {
        throw new Error(`Missing form definition for structured error at field ${name}`);
      }
      error = formatFieldError(
        storedError,
        field.element,
        context.language,
        context.t,
        field.entryNumber
      );
    }
  }

  const updateCharacterError = (value: string, maxLength: number) => {
    if (!field) return;
    setFormikState((previous) => {
      const previousError: FormErrors[string] = getIn(previous.errors, name);
      if (!previousError || typeof previousError !== "object" || !("code" in previousError)) {
        return previous;
      }
      if (
        previousError.code !== "max-length" &&
        (previousError.code !== "required" || value.length <= maxLength)
      ) {
        return previous;
      }
      const nextError = isFieldResponseValid(value, field.element);
      return { ...previous, errors: setIn(previous.errors, name, nextError ?? undefined) };
    });
  };

  return {
    issue,
    error,
    message: typeof error === "string" ? error : undefined,
    updateCharacterError,
  };
};
