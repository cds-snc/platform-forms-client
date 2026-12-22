"use client";
import React from "react";
import { TypeOmit, FormRecord } from "@lib/types";
import { ClosedPage } from "@clientComponents/forms/ClosedPage/ClosedPage";
import { TextPage } from "@clientComponents/forms/TextPage/TextPage";
import { FormWrapper } from "./clientSide";
import { ResumeForm } from "@clientComponents/forms/ResumeForm/ResumeForm";
import { ClosingNotice } from "@gcforms/form-components";
import { GcdsH1 } from "@serverComponents/globals/GcdsH1";
import { cn } from "@lib/utils";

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
        <TextPage formRecord={formRecord} />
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
