"use client";
import React from "react";
import { TypeOmit, FormRecord } from "@lib/types";
import { ClosedPage, TextPage } from "@gcforms/form-components";
import { FormWrapper } from "./clientSide";
import { ResumeForm } from "@clientComponents/formFiller/ResumeForm/ResumeForm";
import { ClosingNotice } from "@gcforms/form-components";
import { GcdsH1 } from "@serverComponents/globals/GcdsH1";
import { cn } from "@lib/utils";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";
import { SaveResponse } from "@clientComponents/formFiller/SaveAndResume/SaveResponse";
import { formHasGroups } from "@gcforms/core";
import { encryptedCache } from "@lib/hooks/useResponseCache";

export interface PageContentProps {
  formRecord: TypeOmit<FormRecord, "name" | "deliveryOption">;
  language: "en" | "fr";
  formTitle: string;
  isPastClosingDate: boolean;
  step: string;
  formId: string;
  saveAndResume: boolean;
}

export const PageContent = ({
  formRecord,
  language,
  formTitle,
  isPastClosingDate,
  step,
  formId,
  saveAndResume,
}: PageContentProps) => {
  const classes = cn("gc-form-wrapper");
  const { submissionId } = useGCFormsContext();

  React.useEffect(() => {
    if (step === "confirmation") {
      encryptedCache.clearCache();
    }
  }, [step]);

  // Closed page
  if (isPastClosingDate) {
    return <ClosedPage language={language} formRecord={formRecord} />;
  }

  // Resume form page
  if (saveAndResume && step === "resume") {
    return (
      <ResumeForm
        titleEn={formRecord.form.titleEn}
        titleFr={formRecord.form.titleFr}
        formId={formId}
      />
    );
  }

  // Confirmation page
  if (step === "confirmation") {
    return (
      <div className={classes}>
        <TextPage
          formRecord={formRecord}
          language={language}
          saveResponse={
            formHasGroups(formRecord.form) ? (
              <SaveResponse submissionId={submissionId || ""} language={language} />
            ) : null
          }
        />
      </div>
    );
  }

  // Form page (default)
  return (
    <div className={classes}>
      <FormWrapper
        header={
          <>
            <ClosingNotice language={language} closingDate={formRecord.closingDate} />
            <GcdsH1 tabIndex={-1}>{formTitle}</GcdsH1>
          </>
        }
        formRecord={formRecord}
      />
    </div>
  );
};
