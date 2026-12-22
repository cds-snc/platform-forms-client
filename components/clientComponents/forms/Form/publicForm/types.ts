import type { TFunction } from "i18next";
import type { Language, PublicFormRecord, Responses } from "@gcforms/types";
import { FormStatus } from "@gcforms/types";
import type { useFormState } from "@gcforms/form-components/react";
import type { ReactNode } from "react";

export type PublicFormProps = {
  formRecord: PublicFormRecord;
  initialValues?: Responses;
  language: Language;
  isPreview?: boolean;
  onSuccess: (id: string, submissionId?: string) => void;
  t: TFunction;
  saveAndResumeEnabled?: boolean;
  setCaptchaFail?: React.Dispatch<React.SetStateAction<boolean>>;
  captchaFail?: boolean;
  disableSubmit?: boolean;
  afterControls?: ReactNode;
};

export type FormState = ReturnType<typeof useFormState>;

export type SubmissionStatus =
  FormStatus | "submitting" | { heading: string; message: string } | undefined;

export const VALIDATION_ERROR_ID = "gc-form-errors";
