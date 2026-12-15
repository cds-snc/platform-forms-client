"use client";

import React, { type JSX } from "react";
import { useTranslation } from "@i18n/client";

import { Validate, PublicFormRecord } from "@lib/types";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";
import { Language } from "@lib/types/form-builder-types";

import { getLocalizedProperty } from "@lib/utils";
import { ga } from "@lib/client/clientHelpers";
import { ForwardArrowIcon24x24 } from "@serverComponents/icons";
import { isFormClosed } from "app/(gcforms)/[locale]/(form filler)/id/[...props]/actions";
import { useRouter } from "next/navigation";
import { formHasGroups } from "@gcforms/core";
import { showReviewPage as hasReviewPage } from "@lib/utils/form-builder/showReviewPage";
import { EventKeys, useCustomEvent } from "@lib/hooks/useCustomEvent";
import { NextButtonGroup } from "@gcforms/form-components";

export const NextButton = ({
  validateForm,
  fallBack,
  language,
  formRecord,
  saveAndResumeEnabled = false,
}: {
  validateForm: Validate["validateForm"];
  fallBack?: () => JSX.Element;
  language: Language;
  formRecord: PublicFormRecord;
  saveAndResumeEnabled?: boolean;
}) => {
  const context = useGCFormsContext();
  const { currentGroup, hasNextAction, handleNextAction, isOffBoardSection } = context;
  const { t } = useTranslation("form-builder");
  const router = useRouter();
  const { Event } = useCustomEvent();

  const checkIfFormClosed = async () => {
    if (await isFormClosed(formRecord.id)) {
      router.refresh();
    }
  };

  if (
    formHasGroups(formRecord.form) &&
    currentGroup &&
    !hasNextAction(currentGroup) &&
    hasReviewPage(formRecord.form)
  ) {
    ga("form_has_dead_end", {
      formId: formRecord.id,
    });
    // @todo investigate why we're hitting this dead end
    // return <div data-testid="dead-end"></div>;
  }

  const getExitUrl = () => {
    const brand = formRecord.form.brand;
    const exitUrl =
      (brand?.[getLocalizedProperty("url", language)] as string | undefined) ?? t("fip.link");
    const group = currentGroup ? formRecord.form.groups?.[currentGroup] : undefined;
    return (language === "en" ? group?.exitUrlEn : group?.exitUrlFr) || exitUrl;
  };

  return (
    <>
      <div className="hidden">{`currentGroup=${currentGroup}`}</div>
      <NextButtonGroup
        language={language}
        navigation={{
          formRecord: context.formRecord,
          groups: context.groups ?? {},
          currentGroup,
          setGroup: context.setGroup,
          getPreviousGroup: context.getPreviousGroup,
          handleNextAction,
          hasNextAction: (groupId) => Boolean(hasNextAction(groupId)),
          isOffBoard: isOffBoardSection,
        }}
        validate={validateForm}
        fallback={fallBack?.()}
        exitHref={getExitUrl}
        onBeforeNext={checkIfFormClosed}
        onValidationError={() => Event.fire(EventKeys.continueValidationError)}
        icon={
          saveAndResumeEnabled ? (
            <ForwardArrowIcon24x24 className="fill-white" title={t("next", { lng: language })} />
          ) : undefined
        }
      >
        {!saveAndResumeEnabled ? (
          t("next", { lng: language })
        ) : (
          <span className="laptop:block hidden">{t("next", { lng: language })}</span>
        )}
      </NextButtonGroup>
    </>
  );
};
