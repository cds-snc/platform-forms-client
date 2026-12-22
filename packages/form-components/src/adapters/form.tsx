"use client";

import { createContext, useContext, type ChangeEvent, type ReactNode } from "react";

export interface FormFieldState<Value = unknown> {
  name: string;
  value: Value;
  onChange?: (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => void;
  onBlur?: (event: React.FocusEvent<HTMLElement>) => void;
  checked?: boolean;
}

export interface FormFieldMeta<Value = unknown> {
  value: Value;
  error?: string;
  touched?: boolean;
}

export interface FormFieldHelpers<Value = unknown> {
  setValue: (value: Value, shouldValidate?: boolean) => void | Promise<unknown>;
  setError: (error: string | undefined) => void;
  setTouched: (touched: boolean, shouldValidate?: boolean) => void | Promise<unknown>;
  removeItem?: (index: number) => void;
}

export interface FormFieldOptions {
  name: string;
  type?: string;
  value?: unknown;
  multiple?: boolean;
}

export type FormFieldStateHook = <Value = unknown>(
  options: FormFieldOptions | string
) => [FormFieldState<Value>, FormFieldMeta<Value>, FormFieldHelpers<Value>];

export type FormStateContextValue = {
  useField: FormFieldStateHook;
};

const FormStateContext = createContext<FormStateContextValue | null>(null);

export function FormStateProvider({
  children,
  useField,
}: {
  children: ReactNode;
  useField: FormFieldStateHook;
}) {
  return <FormStateContext.Provider value={{ useField }}>{children}</FormStateContext.Provider>;
}

export function useFormField<Value = unknown>(options: FormFieldOptions | string) {
  const formState = useContext(FormStateContext);
  if (!formState) {
    throw new Error("Form components require state. Wrap them in FormStateProvider.");
  }

  return formState.useField<Value>(options);
}
