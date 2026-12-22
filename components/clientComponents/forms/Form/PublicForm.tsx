"use client";

import { useEffect, useMemo } from "react";
import {
  AddressLookupProvider,
  FlowFormRenderer,
  FlowReviewPage,
  FormStateProvider,
  FormFlowProvider,
  ReservedGroupIds,
  RichText,
  SubmitProgress,
  formHasReviewPage,
  getFormInitialValues,
  useFormFlow,
  type FormValues,
  type Responses,
} from "@gcforms/form-components";
import { useFormState } from "@gcforms/form-components/react";
import { FormStatus } from "@gcforms/types";

import { useTranslation } from "@i18n/client";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";
import { managedData } from "@lib/managedData";
import { hasFiles } from "@lib/fileExtractor";
import { CaptchaFail } from "@clientComponents/globals/FormCaptcha/CaptchaFail";

import { FormActions } from "./FormActions";
import { useIsHydrated } from "./useIsHydrated";
import { PublicFormControls } from "./publicForm/PublicFormControls";
import { PublicFormStatus } from "./publicForm/PublicFormStatus";
import { useAddressLookupClient } from "./publicForm/addressLookup";
import type { FormState, PublicFormProps } from "./publicForm/types";
import { usePublicFormController } from "./publicForm/usePublicFormController";

function FormIntro({ formRecord, language }: Pick<PublicFormProps, "formRecord" | "language">) {
  const introduction =
    formRecord.form.introduction?.[language === "en" ? "descriptionEn" : "descriptionFr"];
  const privacyPolicy =
    formRecord.form.privacyPolicy?.[language === "en" ? "descriptionEn" : "descriptionFr"];

  return (
    <>
      <RichText>{introduction}</RichText>
      <RichText>{privacyPolicy}</RichText>
    </>
  );
}

function FormContextBridge({ values }: { values: Responses }) {
  const flow = useFormFlow();
  const { setGroup, updateVisibleElementIds } = useGCFormsContext();

  useEffect(() => {
    setGroup(flow.currentGroup);
    updateVisibleElementIds({ ...values, currentGroup: flow.currentGroup ?? "" });
  }, [flow.currentGroup, setGroup, updateVisibleElementIds, values]);

  return null;
}

function PublicFormContent(props: PublicFormProps & { formState: FormState }) {
  const { t } = useTranslation(["common", "form-builder", "review"]);
  const controller = usePublicFormController(props);
  const isHydrated = useIsHydrated();
  const hasReviewPage = formHasReviewPage(props.formRecord);
  const isReview = controller.flow.currentGroup === ReservedGroupIds.REVIEW;
  const isStart = controller.flow.currentGroup === ReservedGroupIds.START;

  if (!isHydrated) return <div className="h-[150dvh]" />;
  if (props.captchaFail) return <CaptchaFail />;
  if (controller.status === "submitting") {
    return (
      <>
        <title>{t("loading")}</title>
        <SubmitProgress spinner={!hasFiles(props.formState.values)} />
      </>
    );
  }

  return (
    <>
      <PublicFormStatus
        formState={props.formState}
        formRecord={props.formRecord}
        language={props.language}
        currentGroup={controller.flow.currentGroup}
        status={controller.status}
        saveAndResumeEnabled={props.saveAndResumeEnabled}
        t={props.t}
      />

      {isStart && <FormIntro formRecord={props.formRecord} language={props.language} />}

      <form
        id="form"
        data-testid="form"
        noValidate
        onKeyDown={controller.handleKeyDown}
        onSubmit={controller.handleSubmit}
      >
        {hasReviewPage && !isReview && !isStart && (
          <h2
            tabIndex={-1}
            data-group={controller.flow.currentGroup || "default"}
            data-testid="focus-h2"
          >
            {controller.flow.getGroupTitle(controller.flow.currentGroup, props.language)}
          </h2>
        )}

        {isReview ? (
          <FlowReviewPage language={props.language} onEdit={controller.editGroup} />
        ) : (
          <FlowFormRenderer
            formRecord={props.formRecord}
            language={props.language}
            managedChoices={managedData}
          />
        )}

        <FormActions
          saveAndResumeEnabled={props.saveAndResumeEnabled}
          formId={props.formRecord.id}
          language={props.language}
          form={props.formRecord.form}
          dirty={props.formState.dirty}
        >
          <PublicFormControls
            formRecord={props.formRecord}
            language={props.language}
            saveAndResumeEnabled={props.saveAndResumeEnabled}
            validate={controller.validateCurrentGroup}
            onValidationError={controller.focusFormErrors}
            onBeforeNext={controller.checkFormOpen}
            disabled={props.disableSubmit || controller.status === FormStatus.FORM_CLOSED_ERROR}
            isSubmitting={controller.isSubmitting}
            submissionError={controller.submissionError}
            submitButtonRef={controller.submitButtonRef}
            afterControls={props.afterControls}
          />
        </FormActions>

        {controller.captchaEnabled && controller.captcha}
      </form>
    </>
  );
}

export function PublicForm(props: PublicFormProps) {
  const initialValues = useMemo(
    () => props.initialValues ?? getFormInitialValues(props.formRecord, props.language),
    [props.formRecord, props.initialValues, props.language]
  );
  const formState = useFormState(
    () => initialValues,
    `${props.formRecord.id}:${props.language}:${props.formRecord.versionNumber ?? 1}`
  );
  const addressLookup = useAddressLookupClient();

  return (
    <AddressLookupProvider adapter={addressLookup}>
      <FormStateProvider useField={formState.useField}>
        <FormFlowProvider formRecord={props.formRecord} values={formState.values as FormValues}>
          <FormContextBridge values={formState.values} />
          <PublicFormContent {...props} formState={formState} />
        </FormFlowProvider>
      </FormStateProvider>
    </AddressLookupProvider>
  );
}
