"use client";

import {
  Formik,
  useField,
  useFormikContext,
  type FieldHookConfig,
  type FormikConfig,
  type FormikHelpers,
  type FormikValues,
} from "formik";
import type { FormEvent, ReactNode } from "react";
import {
  FormAdapterProvider,
  type FormFieldHook,
  type FormFieldOptions,
  type FormFieldState,
} from "./form";
import { removeRowMetadata, removeRowValue } from "./field-path";

export { useFormikContext } from "formik";
export type { FormikHelpers, FormikValues } from "formik";

export const useFormikFieldAdapter: FormFieldHook = <Value,>(
  options: FormFieldOptions | string
) => {
  const [field, meta, helpers] = useField<Value>(
    options as unknown as FieldHookConfig<Value> | string
  );
  const { setFormikState } = useFormikContext<FormikValues>();
  const name = typeof options === "string" ? options : options.name;

  return [
    field,
    meta,
    {
      ...helpers,
      removeItem: (index: number) =>
        setFormikState((current) => ({
          ...current,
          values: removeRowValue(current.values, name, index),
          errors: removeRowMetadata(current.errors, name, index),
          touched: removeRowMetadata(current.touched, name, index),
        })),
    },
  ];
};

export function FormikFormAdapterProvider({ children }: { children: ReactNode }) {
  return <FormAdapterProvider useField={useFormikFieldAdapter}>{children}</FormAdapterProvider>;
}

export interface FormikFormProps<Values extends FormikValues> extends Omit<
  FormikConfig<Values>,
  "children"
> {
  children:
    | ReactNode
    | ((formik: {
        values: Values;
        errors: unknown;
        isSubmitting: boolean;
        validateForm: () => Promise<Record<string, unknown>>;
      }) => ReactNode);
  formProps?: Omit<React.FormHTMLAttributes<HTMLFormElement>, "children" | "onSubmit">;
}

export function FormikForm<Values extends FormikValues>({
  children,
  formProps,
  ...config
}: FormikFormProps<Values>) {
  return (
    <Formik {...config}>
      {(formik) => (
        <FormikFormAdapterProvider>
          <form {...formProps} onSubmit={formik.handleSubmit as (event: FormEvent) => void}>
            {typeof children === "function" ? children(formik) : children}
          </form>
        </FormikFormAdapterProvider>
      )}
    </Formik>
  );
}

export type FormikSubmitHandler<Values extends FormikValues> = (
  values: Values,
  helpers: FormikHelpers<Values>
) => void | Promise<unknown>;

export type { FormFieldState };

export { FormikGeneratedForm, type FormikGeneratedFormProps } from "./formik-full-form";
