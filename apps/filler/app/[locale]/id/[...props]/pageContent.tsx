"use client";

import {
  ClosedPage,
  ClosingNotice,
  TextPage,
  type PublicFormRecord,
} from "@gcforms/form-components";
import type { Responses } from "@gcforms/types";
import { ResumeForm } from "@fillerClientComponents/ResumeForm";
import { cn } from "@fillerLib/utils";
import { FormWrapper } from "./clientSide";

export function PageContent({
  formRecord,
  language,
  formTitle,
  isPastClosingDate,
  step,
  formId,
  saveAndResume,
  hCaptchaEnabledSetting,
  initialResponses,
}: {
  formRecord: PublicFormRecord;
  language: "en" | "fr";
  formTitle: string;
  isPastClosingDate: boolean;
  step: string;
  formId: string;
  saveAndResume: boolean;
  hCaptchaEnabledSetting: boolean;
  initialResponses?: Responses;
}) {
  if (isPastClosingDate)
    return <ClosedPage language={language} formRecord={formRecord} />;

  if (saveAndResume && step === "resume") {
    return <ResumeForm formId={formId} language={language} title={formTitle} />;
  }

  if (step === "confirmation") {
    return (
      <div className={cn("gc-form-wrapper")}>
        <TextPage formRecord={formRecord} language={language} />
      </div>
    );
  }

  return (
    <div className={cn("gc-form-wrapper")}>
      <FormWrapper
        header={
          <>
            <ClosingNotice
              language={language}
              closingDate={formRecord.closingDate}
            />
            <h1 tabIndex={-1}>{formTitle}</h1>
          </>
        }
        formRecord={formRecord}
        language={language}
        hCaptchaEnabledSetting={hCaptchaEnabledSetting}
        initialResponses={initialResponses}
      />
    </div>
  );
}
