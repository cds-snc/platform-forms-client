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

export type FormFieldHook = <Value = unknown>(
  options: FormFieldOptions | string
) => [FormFieldState<Value>, FormFieldMeta<Value>, FormFieldHelpers<Value>];

export type FormAdapterContextValue = {
  useField: FormFieldHook;
};

const FormAdapterContext = createContext<FormAdapterContextValue | null>(null);

export function FormAdapterProvider({
  children,
  useField,
}: {
  children: ReactNode;
  useField: FormFieldHook;
}) {
  return <FormAdapterContext.Provider value={{ useField }}>{children}</FormAdapterContext.Provider>;
}

export function useFormField<Value = unknown>(options: FormFieldOptions | string) {
  const adapter = useContext(FormAdapterContext);
  if (!adapter) {
    throw new Error(
      "Form components require a form adapter. Wrap them in FormAdapterProvider or use the @gcforms/form-components/formik entry point."
    );
  }

  return adapter.useField<Value>(options);
}

export type FormValuesAdapter = Record<string, unknown>;
