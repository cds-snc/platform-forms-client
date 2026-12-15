"use client";

import type { FormHTMLAttributes, ReactNode } from "react";
import { checkVisibilityRecursive } from "@gcforms/core";
import type { FormikHelpers } from "formik";
import type { i18n as I18nInstance } from "i18next";
import type { FormValues, Language, PublicFormRecord, Responses } from "../types";
import { FormikForm } from "./formik";
import { FormRenderer, type FormRendererProps } from "../FormRenderer";
import { FormTranslationProvider } from "../i18n";
import { getFormInitialValues } from "../renderer";

export interface FormikGeneratedFormProps extends Omit<FormRendererProps, "before" | "after"> {
  formRecord: PublicFormRecord;
  language: Language;
  initialValues?: Responses;
  onSubmit: (values: Responses, helpers: FormikHelpers<Responses>) => void | Promise<unknown>;
  validate?: (values: Responses) => Record<string, unknown> | Promise<Record<string, unknown>>;
  i18n?: I18nInstance;
  formProps?: Omit<FormHTMLAttributes<HTMLFormElement>, "children" | "onSubmit">;
  submit?: ReactNode;
}

export function FormikGeneratedForm({
  formRecord,
  language,
  initialValues,
  onSubmit,
  validate,
  i18n,
  formProps,
  submit,
  ...rendererProps
}: FormikGeneratedFormProps) {
  const form = (
    <FormikForm
      initialValues={initialValues ?? getFormInitialValues(formRecord, language)}
      enableReinitialize
      validate={validate}
      onSubmit={onSubmit}
      formProps={formProps}
    >
      {(formik) => {
        const values = formik.values as FormValues;
        const visibleElementIds =
          rendererProps.visibleElementIds ??
          new Set(
            formRecord.form.elements
              .filter((element) => checkVisibilityRecursive(formRecord, element, values))
              .map((element) => element.id.toString())
          );

        return (
          <>
            <FormRenderer
              formRecord={formRecord}
              language={language}
              {...rendererProps}
              visibleElementIds={visibleElementIds}
            />
            {submit}
          </>
        );
      }}
    </FormikForm>
  );

  return i18n ? <FormTranslationProvider i18n={i18n}>{form}</FormTranslationProvider> : form;
}
