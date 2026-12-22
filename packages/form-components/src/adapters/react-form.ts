"use client";

import { useMemo, useState } from "react";
import type { Responses } from "../types";
import {
  getFieldValue,
  reindexFields,
  removeRowMetadata,
  removeRowValue,
  setFieldValue,
} from "./field-path";
import type { FormFieldStateHook } from "./form";
import { valuesAreEqual } from "../utils/valuesAreEqual";

export type FormErrors = Record<string, unknown>;

type FormState = {
  resetKey: unknown;
  initialValues: Responses;
  values: Responses;
  validationErrors: FormErrors;
  fieldErrors: Record<string, string>;
  touched: Record<string, boolean>;
};

function mergeErrors(
  validationErrors: FormErrors,
  fieldErrors: Record<string, string>,
  includeField: (name: string) => boolean = () => true
): FormErrors {
  return Object.entries(fieldErrors).reduce((errors, [name, message]) => {
    if (!includeField(name)) return errors;
    const parts = name.split(".");
    // Preserve a parent error instead of attempting to replace it with a nested property.
    if (
      parts.some(
        (_, index) =>
          index > 0 && typeof getFieldValue(errors, parts.slice(0, index).join(".")) === "string"
      )
    )
      return errors;
    return setFieldValue(errors, name, message);
  }, validationErrors);
}

function initialState(values: Responses, resetKey: unknown): FormState {
  return {
    resetKey,
    initialValues: values,
    values,
    validationErrors: {},
    fieldErrors: {},
    touched: {},
  };
}

export function useFormState(initialValues: () => Responses, resetKey?: unknown) {
  const [storedState, setState] = useState(() => initialState(initialValues(), resetKey));
  // Reset during render when external identity changes so consumers never receive stale values for a render.
  const state = Object.is(storedState.resetKey, resetKey)
    ? storedState
    : initialState(initialValues(), resetKey);
  if (state !== storedState) setState(state);

  const errors = useMemo(
    () => mergeErrors(state.validationErrors, state.fieldErrors),
    [state.validationErrors, state.fieldErrors]
  );

  const useField: FormFieldStateHook = <Value>(options: string | { name: string }) => {
    const name = typeof options === "string" ? options : options.name;
    const value = getFieldValue(state.values, name) as Value;
    // Address components can receive nested errors despite the field hook's string type.
    const error = (state.fieldErrors[name] ?? getFieldValue(errors, name)) as string | undefined;
    const helpers = useMemo(
      () => ({
        setValue: (nextValue: Value) =>
          setState((current) =>
            Object.is(getFieldValue(current.values, name), nextValue)
              ? current
              : { ...current, values: setFieldValue(current.values, name, nextValue) }
          ),
        setError: (message: string | undefined) =>
          setState((current) => {
            const fieldErrors = { ...current.fieldErrors };
            if (message === undefined) delete fieldErrors[name];
            else fieldErrors[name] = message;
            return { ...current, fieldErrors };
          }),
        setTouched: (isTouched: boolean) =>
          setState((current) => ({
            ...current,
            touched: { ...current.touched, [name]: isTouched },
          })),
        // Remove the row and reindex all associated state in the same update.
        removeItem: (index: number) =>
          setState((current) => ({
            ...current,
            values: removeRowValue(current.values, name, index),
            validationErrors: removeRowMetadata(current.validationErrors, name, index),
            fieldErrors: reindexFields(current.fieldErrors, name, index),
            touched: reindexFields(current.touched, name, index),
          })),
      }),
      [name]
    );

    return [
      {
        name,
        value,
        onChange: (event) => helpers.setValue(event.target.value as Value),
        onBlur: () => helpers.setTouched(true),
      },
      { value, error, touched: state.touched[name] },
      helpers,
    ];
  };

  function validate(
    validationErrors: FormErrors,
    includeField?: (name: string) => boolean
  ): FormErrors {
    setState((current) => ({ ...current, validationErrors }));
    // The returned object can be scoped to active fields while field errors remain stored for the UI.
    return mergeErrors(validationErrors, state.fieldErrors, includeField);
  }

  function reset() {
    setState(initialState(initialValues(), resetKey));
  }

  function clearErrors() {
    setState((current) =>
      Object.keys(current.validationErrors).length === 0 &&
      Object.keys(current.fieldErrors).length === 0
        ? current
        : { ...current, validationErrors: {}, fieldErrors: {} }
    );
  }

  return {
    values: state.values,
    errors,
    dirty: !valuesAreEqual(state.initialValues, state.values),
    useField,
    validate,
    clearErrors,
    reset,
  };
}
