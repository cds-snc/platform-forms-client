import { Alert, type Responses } from "@gcforms/form-components";
import { FormStatus, type Language, type PublicFormRecord } from "@gcforms/types";

import { ErrorStatus } from "@lib/constants";
import { getErrorList } from "@lib/validation/validation";
import { SaveAndResumeButton } from "@clientComponents/forms/SaveAndResume/SaveAndResumeButton";
import { StatusError } from "@clientComponents/forms/StatusError/StatusError";

import type { FormState, SubmissionStatus } from "./types";
import { VALIDATION_ERROR_ID } from "./types";

export function PublicFormStatus({
  formState,
  formRecord,
  language,
  currentGroup,
  status,
  saveAndResumeEnabled,
  t,
}: {
  formState: FormState;
  formRecord: PublicFormRecord;
  language: Language;
  currentGroup: string | null;
  status: SubmissionStatus;
  saveAndResumeEnabled?: boolean;
  t: (key: string, options?: Record<string, unknown>) => string;
}) {
  const validationErrors = getErrorList({
    formRecord,
    currentGroup,
    errors: formState.errors as Responses,
  });
  const statusHeading =
    typeof status === "object" && status !== null
      ? status.heading
      : status === FormStatus.ERROR
        ? t("server-error", { lng: language })
        : status === FormStatus.FORM_CLOSED_ERROR
          ? (language === "en"
              ? formRecord.closedDetails?.messageEn
              : formRecord.closedDetails?.messageFr) || t("form-closed-error", { lng: language })
          : undefined;
  const statusMessage = typeof status === "object" && status !== null ? status.message : undefined;

  return (
    <>
      {statusHeading && (
        <Alert
          type={ErrorStatus.ERROR}
          heading={statusHeading}
          id={`${VALIDATION_ERROR_ID}-server`}
          focussable
          cta={saveAndResumeEnabled ? <SaveAndResumeButton language={language} /> : undefined}
        >
          {statusMessage && <p className="mb-4">{statusMessage}</p>}
        </Alert>
      )}

      {status === FormStatus.SERVER_ID_ERROR && (
        <StatusError formId={formRecord.id} language={language} />
      )}

      {validationErrors && (
        <Alert
          type={ErrorStatus.ERROR}
          heading={t("input-validation.heading", { lng: language })}
          validation
          id={VALIDATION_ERROR_ID}
          focussable
        >
          {validationErrors}
        </Alert>
      )}
    </>
  );
}
