"use client";
import { useRouter } from "next/navigation";
import { NextButton } from "@clientComponents/formFiller/NextButton/NextButton";
import { useTranslation } from "@i18n/client";
import { FormRecord, TypeOmit } from "@lib/types";
import { Form } from "@clientComponents/formFiller/Form/Form";
import React, { useMemo, useState } from "react";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";

import { getRenderedForm } from "@gcforms/form-components";
import { mergeFormValuesWithInitialValues } from "@gcforms/form-components";
import { ToastContainer } from "@formBuilder/components/shared/Toast";
import { TextPage } from "@gcforms/form-components";
import { showReviewPage } from "@root/lib/utils/form-builder/showReviewPage";
import { useUpdateHeadTitle } from "@root/lib/hooks/useUpdateHeadTitle";
import { getLocalizedProperty, LocalizedElementProperties, Language } from "@root/lib/utils";
import { LOCKED_GROUPS } from "@formBuilder/components/shared/right-panel/headless-treeview/constants";
import { encryptedCache, useResponsesCache } from "@root/lib/hooks/useResponseCache";
import { formHasGroups } from "@gcforms/core";
import { SaveResponse } from "@clientComponents/formFiller/SaveAndResume/SaveResponse";
import { managedData } from "@lib/managedData";

export const FormWrapper = ({
  formRecord,
  header,
}: {
  formRecord: TypeOmit<FormRecord, "name" | "deliveryOption">;
  header: React.ReactNode;
}) => {
  // TODO cast language as "en" | "fr" in TS below
  const {
    t,
    i18n: { language },
  } = useTranslation(["common", "confirmation", "form-closed", "review"]);
  const {
    setSubmissionId,
    submissionId,
    submissionDate,
    setSubmissionDate,
    currentGroup,
    getGroupTitle,
  } = useGCFormsContext();
  const [captchaFail, setCaptchaFail] = useState(false);
  const { cachedSession } = useResponsesCache();
  const saveAndResume = formRecord?.saveAndResume;

  // Generate form elements on the client to ensure Formik context is available
  const currentForm = useMemo(() => {
    return getRenderedForm(formRecord, language as Language, managedData);
  }, [formRecord, language]);

  const router = useRouter();

  // For multi-page forms update the sub page head title or review page title
  // Single-page forms will be skipped since since the title set in page.tsx is sufficient
  // Updating the confirmation page title is handled in the TextPage component
  const getPageTitle = () => {
    const formTitle = String(
      formRecord.form[getLocalizedProperty(LocalizedElementProperties.TITLE, language as Language)]
    );

    if (currentGroup === LOCKED_GROUPS.START) {
      return formTitle;
    }

    const isReviewPage = showReviewPage(formRecord.form) && currentGroup === LOCKED_GROUPS.REVIEW;
    if (isReviewPage) {
      return `${formTitle} - ${t("reviewForm", { lng: language, ns: "review" })}`;
    }

    return `${formTitle} - ${getGroupTitle(currentGroup, language as Language)}`;
  };
  const isMultiPageForm = showReviewPage(formRecord.form);
  useUpdateHeadTitle(getPageTitle(), isMultiPageForm);

  const initialValues = useMemo(() => {
    if (!cachedSession) {
      return undefined;
    }

    if (!cachedSession.values) {
      return undefined;
    }

    // Merge restored answers onto the current form defaults so any newly added
    // elements still get an explicit empty initial value and participate in validation.
    return mergeFormValuesWithInitialValues(formRecord, language as Language, cachedSession.values);
  }, [cachedSession, formRecord, language]);

  React.useEffect(() => {
    if (submissionId && submissionDate) {
      encryptedCache.clearCache();
    }
  }, [submissionDate, submissionId]);

  // Show confirmation page if submissionId is present
  if (submissionId && submissionDate) {
    return (
      <div className="gc-form-wrapper">
        <style dangerouslySetInnerHTML={{ __html: `.gc-date-modified { display: none; }` }} />
        <TextPage
          formRecord={formRecord}
          language={language as Language}
          saveResponse={
            saveAndResume && formHasGroups(formRecord.form) ? (
              <SaveResponse submissionId={submissionId} language={language as Language} />
            ) : null
          }
        />
        {saveAndResume && (
          <ToastContainer limit={1} autoClose={5000} containerId="public-facing-form" />
        )}
      </div>
    );
  }

  return (
    <div id="form-filler">
      {/* Hide "last modified date" on Captcha fail page to avoid user confution */}
      {captchaFail && (
        <style dangerouslySetInnerHTML={{ __html: `.gc-date-modified { display: none; }` }} />
      )}

      {header}

      <Form
        initialValues={initialValues || undefined}
        formRecord={formRecord}
        language={language as Language}
        onSuccess={(formID, submissionId) => {
          // Set submissionId in context
          // which will trigger confirmation page content to render
          if (submissionId) {
            setSubmissionId(submissionId);
          }
          const submissionDate = new Date().toISOString();
          setSubmissionDate(submissionDate);

          if (!formHasGroups(formRecord.form)) {
            // For legacy forms without groups, redirect to the confirmation page
            // We don't have a review page for legacy forms without groups, so we redirect directly to confirmation
            router.push(`/${language}/id/${formID}/confirmation`);
          }
        }}
        t={t}
        saveAndResumeEnabled={saveAndResume}
        renderSubmit={({ validateForm, fallBack }) => {
          return (
            <NextButton
              formRecord={formRecord}
              language={language as Language}
              validateForm={validateForm}
              fallBack={fallBack}
              saveAndResumeEnabled={saveAndResume}
            />
          );
        }}
        // Used in Formik handleSubmit where there is no access to useGCFormsContext
        currentGroup={currentGroup}
        setCaptchaFail={setCaptchaFail}
        captchaFail={captchaFail}
      >
        {currentForm}
      </Form>

      {saveAndResume && (
        <>
          <ToastContainer
            limit={1}
            autoClose={false}
            containerId="public-facing-form"
            ariaLabel="Form notifications: Alt+T"
          />
          <ToastContainer
            limit={1}
            autoClose={false}
            containerId="public-facing-form-wide"
            width="750px"
            ariaLabel="Restore warning notifications: Alt+T"
          />
        </>
      )}
    </div>
  );
};
