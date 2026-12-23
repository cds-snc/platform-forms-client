"use client";

import type { FormHTMLAttributes, ReactNode } from "react";
import { checkVisibilityRecursive } from "@gcforms/core";
import type { FormikHelpers } from "formik";
import type { i18n as I18nInstance } from "i18next";
import type { FormValues, Language, PublicFormRecord, Responses } from "../types";
import { FormikForm } from "./formik";
import { FlowFormRenderer, FormRenderer, type FormRendererProps } from "../FormRenderer";
import { FormTranslationProvider } from "../i18n";
import { getFormInitialValues } from "../renderer";
import { FormFlowProvider, ReservedGroupIds, useFormFlow } from "./flow";
import { BackButtonGroup, NextButtonGroup } from "../Navigation/Navigation";
import { FlowReviewPage } from "../Review/Review";

export interface FormikGeneratedFormProps extends Omit<FormRendererProps, "before" | "after"> {
  formRecord: PublicFormRecord;
  language: Language;
  initialValues?: Responses;
  onSubmit: (values: Responses, helpers: FormikHelpers<Responses>) => void | Promise<unknown>;
  validate?: (values: Responses) => Record<string, unknown> | Promise<Record<string, unknown>>;
  i18n?: I18nInstance;
  formProps?: Omit<FormHTMLAttributes<HTMLFormElement>, "children" | "onSubmit">;
  submit?: ReactNode;
  groupNavigation?: boolean;
  reviewTitle?: ReactNode;
  onValidationError?: () => void;
}

function GroupedGeneratedForm({
  formRecord,
  language,
  validate,
  submit,
  reviewTitle,
  onValidationError,
  rendererProps,
}: {
  formRecord: PublicFormRecord;
  language: Language;
  validate: () => Promise<Record<string, unknown>>;
  submit?: ReactNode;
  reviewTitle?: ReactNode;
  onValidationError?: () => void;
  rendererProps: Omit<
    FormRendererProps,
    "formRecord" | "language" | "visibleElementIds" | "before" | "after"
  >;
}) {
  const { currentGroup } = useFormFlow();
  return (
    <>
      {currentGroup === ReservedGroupIds.REVIEW ? (
        <FlowReviewPage language={language} title={reviewTitle} />
      ) : (
        <FlowFormRenderer formRecord={formRecord} language={language} {...rendererProps} />
      )}
      <BackButtonGroup language={language} />
      <NextButtonGroup
        language={language}
        validate={validate}
        onValidationError={onValidationError}
        fallback={submit}
      />
    </>
  );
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
  groupNavigation = false,
  reviewTitle,
  onValidationError,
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
        if (groupNavigation) {
          const { visibleElementIds: _visibleElementIds, ...groupRendererProps } = rendererProps;
          return (
            <FormFlowProvider formRecord={formRecord} values={values}>
              <GroupedGeneratedForm
                formRecord={formRecord}
                language={language}
                validate={formik.validateForm}
                submit={submit}
                reviewTitle={reviewTitle}
                onValidationError={onValidationError}
                rendererProps={groupRendererProps}
              />
            </FormFlowProvider>
          );
        }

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
