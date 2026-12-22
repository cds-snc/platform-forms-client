import {
  BackButtonGroup,
  Button,
  NextButtonGroup,
  ReservedGroupIds,
  useFormFlow,
} from "@gcforms/form-components";
import type { Language, PublicFormRecord } from "@gcforms/types";
import type { RefObject } from "react";

import { useTranslation } from "@i18n/client";
import { getLocalizedProperty } from "@lib/utils";
import { focusHeadingBySelector } from "@lib/client/clientHelpers";
import { BackArrowIcon24x24, ForwardArrowIcon24x24 } from "@serverComponents/icons";

import { SubmitButton } from "../SubmitButton";

function ReviewBackButton({
  language,
  saveAndResumeEnabled,
}: {
  language: Language;
  saveAndResumeEnabled: boolean;
}) {
  const { t } = useTranslation("review");
  const { currentGroup, getPreviousGroup, setGroup } = useFormFlow();
  if (currentGroup !== ReservedGroupIds.REVIEW) return null;

  return (
    <Button
      type="button"
      theme="secondary"
      className="group mr-4"
      dataTestId="backButton"
      onClick={() => {
        setGroup(getPreviousGroup(currentGroup));
        focusHeadingBySelector(["form h2", "h1"]);
      }}
    >
      {!saveAndResumeEnabled ? (
        t("goBack", { lng: language })
      ) : (
        <>
          <BackArrowIcon24x24 className="group-focus:fill-white group-active:fill-white" />
          <span className="laptop:block hidden">{t("goBack", { lng: language })}</span>
        </>
      )}
    </Button>
  );
}

export function PublicFormControls({
  formRecord,
  language,
  saveAndResumeEnabled,
  validate,
  onValidationError,
  onBeforeNext,
  disabled,
  isSubmitting,
  submissionError,
  submitButtonRef,
  afterControls,
}: {
  formRecord: PublicFormRecord;
  language: Language;
  saveAndResumeEnabled?: boolean;
  validate: () => Record<string, unknown>;
  onValidationError: () => void;
  onBeforeNext: () => Promise<void>;
  disabled: boolean;
  isSubmitting: boolean;
  submissionError: boolean;
  submitButtonRef: RefObject<HTMLButtonElement | null>;
  afterControls?: React.ReactNode;
}) {
  const { t } = useTranslation(["form-builder", "review"]);
  const flow = useFormFlow();
  const customExitUrl =
    flow.currentGroup && formRecord.form.groups?.[flow.currentGroup]
      ? formRecord.form.groups[flow.currentGroup][getLocalizedProperty("exitUrl", language)]
      : undefined;
  const brandUrl = formRecord.form.brand?.[getLocalizedProperty("url", language)] as
    string | undefined;
  const exitHref = (customExitUrl as string | undefined) ?? brandUrl ?? t("fip.link");
  const nextLabel = t("next", { lng: language });
  const backLabel = t("goBack", { lng: language });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <BackButtonGroup
        language={language}
        icon={
          saveAndResumeEnabled ? (
            <BackArrowIcon24x24 className="group-focus:fill-white group-active:fill-white" />
          ) : undefined
        }
      >
        {!saveAndResumeEnabled ? (
          backLabel
        ) : (
          <span className="laptop:block hidden">{backLabel}</span>
        )}
      </BackButtonGroup>
      <div className="flex">
        <NextButtonGroup
          language={language}
          validate={validate}
          onValidationError={onValidationError}
          onBeforeNext={onBeforeNext}
          exitHref={exitHref}
          fallback={
            <div className="flex">
              <ReviewBackButton
                language={language}
                saveAndResumeEnabled={Boolean(saveAndResumeEnabled)}
              />
              <SubmitButton
                disabled={disabled}
                isSubmitting={isSubmitting}
                submissionError={submissionError}
                buttonRef={(element) => {
                  submitButtonRef.current = element;
                }}
              />
            </div>
          }
        >
          {!saveAndResumeEnabled ? (
            nextLabel
          ) : (
            <span className="laptop:block hidden">{nextLabel}</span>
          )}
          {saveAndResumeEnabled && (
            <ForwardArrowIcon24x24 className="fill-white" title={nextLabel} />
          )}
        </NextButtonGroup>
      </div>
      {afterControls}
    </div>
  );
}
