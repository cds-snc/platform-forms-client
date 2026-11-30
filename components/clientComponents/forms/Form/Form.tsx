"use client";
import React, { useEffect } from "react";
import { FormikProvider, useFormik } from "formik";
import { getFormInitialValues } from "@lib/formBuilder";
import { getErrorList } from "@lib/validation/validation";
import { validateOnSubmit } from "@gcforms/core";

import { type FormProps, type FormRenderProps } from "./types";
import { type Responses as FormikResponses } from "@lib/types";

import { useTranslation } from "@i18n/client";

import { useSyncVisibleElementIds } from "@lib/hooks/useSyncVisibleElementIds";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";
import { showReviewPage } from "@lib/utils/form-builder/showReviewPage";
import { CaptchaFail } from "@clientComponents/globals/FormCaptcha/CaptchaFail";
import { SubmitProgress } from "@clientComponents/forms/SubmitProgress/SubmitProgress";
import { hasFiles } from "@lib/fileExtractor";

import { LOCKED_GROUPS } from "@formBuilder/components/shared/right-panel/headless-treeview/constants";
import { FormBody } from "./FormBody";
import { FormStatusAlerts } from "./FormStatusAlerts";
import { getFormStatusError } from "./getFormStatusError";
import { submitFormValues } from "./submitFormValues";
import { useFormErrorFocus } from "./useFormErrorFocus";
import { useIsHydrated } from "./useIsHydrated";
import { useFormHCaptcha } from "./useFormHCaptcha";
import { FormErrorContext } from "./StructuredErrors";
import { formatErrors } from "@lib/validation/formatErrors";

/**
 * The main content of the form, handling rendering of status alerts, form body, and submission states.
 * @param props - The properties passed down from the parent form component.
 */
const FormContent: React.FC<FormRenderProps> = (props) => {
  const {
    status,
    language,
    formRecord: { id: formID, form },
    dirty,
  }: FormRenderProps = props;

  const { t } = useTranslation();
  const isHydrated = useIsHydrated();

  const { currentGroup, getGroupTitle } = useGCFormsContext();
  const isShowReviewPage = showReviewPage(form);
  const showIntro = currentGroup === LOCKED_GROUPS.START;

  // Clear stale validation errors when navigating between groups (pages)
  useEffect(() => {
    props.setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentGroup, language]);

  // Used to set any values we'd like available during Formik submission.
  useSyncVisibleElementIds();

  const errorList = props.errors
    ? getErrorList({
        ...props,
        errors: formatErrors(props.errors, form.elements, language, props.t),
        currentGroup,
      })
    : null;
  const errorId = "gc-form-errors";
  const serverErrorId = `${errorId}-server`;
  const formStatusError = getFormStatusError(
    props,
    language,
    t("server-error"),
    t("form-closed-error")
  );

  useFormErrorFocus(props, formStatusError, errorList, errorId, serverErrorId);

  // Don't prerender the form on the server because inputs will change and cause
  // hydration errors based on state stored client side
  if (!isHydrated) {
    return <div className="h-[150dvh]" />;
  }

  // Show the Captcha fail screen when hCAPTCHA detects a suspicous user
  // Note: check done here vs higher in the tree so the Form session will still exist on the screen
  if (props.captchaFail) {
    return <CaptchaFail />;
  }

  if (status === "submitting") {
    return (
      <>
        <title>{t("loading")}</title>
        <SubmitProgress spinner={!hasFiles(props.values)} />
      </>
    );
  }

  return (
    <>
      <FormStatusAlerts
        props={props}
        formStatusError={formStatusError}
        errorList={errorList}
        serverErrorId={serverErrorId}
        errorId={errorId}
        language={language}
        formID={formID}
      />

      <FormBody
        props={props}
        formID={formID}
        form={form}
        dirty={dirty}
        currentGroup={currentGroup}
        getGroupTitle={getGroupTitle}
        isShowReviewPage={isShowReviewPage}
        showIntro={showIntro}
      />
    </>
  );
};

export const Form: React.FC<FormProps> = (props) => {
  const submitButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const captchaCancelledRef = React.useRef(false);

  const { captcha, captchaControls, captchaEnabled } = useFormHCaptcha({
    isPublished: props.formRecord.isPublished,
    language: props.language,
    setCaptchaFail: props.setCaptchaFail,
    onCaptchaCancelled: () => {
      captchaCancelledRef.current = true;
    },
  });

  const formik = useFormik<FormikResponses>({
    validateOnChange: false,
    validateOnBlur: false,
    enableReinitialize: true, // needed when switching languages
    initialValues: props.initialValues ?? getFormInitialValues(props.formRecord, props.language),
    validate: (values) => validateOnSubmit(values, { formRecord: props.formRecord }),
    onSubmit: (values, formikBag) => submitFormValues(values, formikBag, props, captchaControls),
  });

  useEffect(() => {
    // Return focus to the submit button if the captcha challenge was cancelled
    if (!formik.isSubmitting && captchaCancelledRef.current) {
      captchaCancelledRef.current = false;
      submitButtonRef.current?.focus();
    }
  }, [formik.isSubmitting]);

  return (
    <FormErrorContext.Provider
      value={{ elements: props.formRecord.form.elements, language: props.language, t: props.t }}
    >
      <FormikProvider value={formik}>
        <FormContent
          {...props}
          {...formik}
          captcha={captcha}
          captchaEnabled={captchaEnabled}
          submitButtonRef={(element) => {
            submitButtonRef.current = element;
          }}
        />
      </FormikProvider>
    </FormErrorContext.Provider>
  );
};
