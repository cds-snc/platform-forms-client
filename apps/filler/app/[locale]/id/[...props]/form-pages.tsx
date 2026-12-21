"use client";

import {
  Alert,
  BackButtonGroup,
  Button,
  ErrorListItem,
  FlowFormRenderer,
  FlowReviewPage,
  NextButtonGroup,
  ReservedGroupIds,
  formHasReviewPage,
  useFormFlow,
  type Language,
  type PublicFormRecord,
} from "@gcforms/form-components";
import type { useFormAdapter } from "@gcforms/form-components/react";
import { useEffect, type FormEvent, type KeyboardEvent } from "react";
import { useTranslation } from "@fillerI18n/client";
import {
  getLocalizedProperty,
  LocalizedElementProperties,
} from "@fillerLib/form";
import { getErrorMessages, validateForm } from "./form-helpers";
import { SaveAndResume } from "@fillerClientComponents/SaveAndResume";

function focusErrors() {
  requestAnimationFrame(() => document.getElementById("form-errors")?.focus());
}

export function FormPages({
  formRecord,
  language,
  adapter,
  onSubmit,
  submitting,
  onGroupChange,
}: {
  formRecord: PublicFormRecord;
  language: Language;
  adapter: ReturnType<typeof useFormAdapter>;
  onSubmit: () => Promise<void>;
  submitting: boolean;
  onGroupChange: (group: string) => void;
}) {
  const { t } = useTranslation(["common", "form-builder", "review"]);
  const {
    currentGroup,
    getGroupTitle,
    groups,
    handleNextAction,
    hasNextAction,
    setGroup,
    visibleElementIds,
  } = useFormFlow();
  const { values, errors } = adapter;
  const formTitle = String(
    formRecord.form[
      getLocalizedProperty(LocalizedElementProperties.TITLE, language)
    ],
  );

  useEffect(() => {
    onGroupChange(currentGroup ?? "start");
  }, [currentGroup, onGroupChange]);

  useEffect(() => {
    if (!Object.keys(groups).length) return;
    const pageTitle =
      currentGroup === ReservedGroupIds.REVIEW
        ? t("reviewForm", { ns: "review" })
        : getGroupTitle(currentGroup, language);
    document.title = pageTitle ? `${formTitle} - ${pageTitle}` : formTitle;
  }, [currentGroup, formTitle, getGroupTitle, groups, language, t]);

  const currentErrors = formRecord.form.layout.flatMap((id) => {
    const element = formRecord.form.elements.find((item) => item.id === id);
    const isInCurrentGroup =
      !Object.keys(groups).length ||
      currentGroup === ReservedGroupIds.REVIEW ||
      (currentGroup &&
        groups[currentGroup]?.elements.includes(String(element?.id)));
    return element &&
      getErrorMessages(errors[element.id]).length > 0 &&
      (currentGroup === ReservedGroupIds.REVIEW ||
        !visibleElementIds ||
        visibleElementIds.has(String(element.id))) &&
      isInCurrentGroup
      ? [element]
      : [];
  });

  function validateCurrentGroup() {
    if (!currentGroup)
      throw new Error("Cannot validate without a current form group");
    const validation = validateForm(formRecord, values, currentGroup, t);
    return adapter.validate(validation.errors, (name) =>
      validation.visibleElementIds.has(name.split(".")[0] ?? ""),
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (
      event.key === "Enter" &&
      event.target instanceof HTMLInputElement &&
      !["radio", "checkbox"].includes(event.target.type) &&
      currentGroup !== ReservedGroupIds.REVIEW
    ) {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (
      !currentGroup ||
      currentGroup === ReservedGroupIds.REVIEW ||
      currentGroup === ReservedGroupIds.END ||
      !hasNextAction(currentGroup) ||
      !formHasReviewPage(formRecord)
    ) {
      event.preventDefault();
      const validation = validateForm(formRecord, values, "", t);
      const allErrors = adapter.validate(validation.errors, (name) =>
        validation.visibleElementIds.has(name.split(".")[0] ?? ""),
      );
      if (Object.keys(allErrors).length > 0) {
        const firstGroup = Object.entries(groups).find(([, group]) =>
          group.elements.some((id) => allErrors[id]),
        );
        if (firstGroup) setGroup(firstGroup[0]);
        focusErrors();
        return;
      }
      await onSubmit();
      return;
    }

    event.preventDefault();
    if (Object.keys(validateCurrentGroup()).length > 0) {
      focusErrors();
    } else if (handleNextAction()) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("form h2")?.focus(),
      );
    }
  }

  return (
    <form noValidate onKeyDown={handleKeyDown} onSubmit={handleFormSubmit}>
      {currentErrors.length > 0 && (
        <Alert
          type="ERROR"
          validation
          tabIndex={-1}
          id="form-errors"
          heading={t("input-validation.heading", { ns: "common" })}
        >
          <ol>
            {currentErrors.map((element) => {
              const title = String(
                element.properties[
                  getLocalizedProperty(
                    LocalizedElementProperties.TITLE,
                    language,
                  )
                ],
              );
              return (
                <ErrorListItem
                  key={element.id}
                  errorKey={String(element.id)}
                  value={`${title}: ${getErrorMessages(errors[element.id]).join("; ")}`}
                />
              );
            })}
          </ol>
        </Alert>
      )}
      {currentGroup === ReservedGroupIds.REVIEW ? (
        <FlowReviewPage
          language={language}
          onEdit={setGroup}
          startSectionTitle={t("logic.start", { ns: "common" })}
        />
      ) : (
        <>
          {getGroupTitle(currentGroup, language) && (
            <h2 tabIndex={-1}>{getGroupTitle(currentGroup, language)}</h2>
          )}
          <FlowFormRenderer formRecord={formRecord} language={language} />
        </>
      )}
      <BackButtonGroup language={language} />
      <div
        className={
          formRecord.saveAndResume
            ? "border-gcds-blue-muted bg-gcds-blue-100 sticky bottom-0 mt-10 flex items-center justify-between gap-4 border-l-4 p-4"
            : undefined
        }
        role={formRecord.saveAndResume ? "region" : undefined}
        aria-label={
          formRecord.saveAndResume
            ? t("saveAndResume.navigationLabel")
            : undefined
        }
      >
        <NextButtonGroup
          language={language}
          validate={validateCurrentGroup}
          onValidationError={focusErrors}
          fallback={
            <Button
              key="submit"
              type="submit"
              theme="primary"
              disabled={submitting}
            >
              {t("submitButton", { ns: "common" })}
            </Button>
          }
        />
        {formRecord.saveAndResume && (
          <SaveAndResume
            formRecord={formRecord}
            values={values}
            currentGroup={currentGroup ?? "start"}
            language={language}
          />
        )}
      </div>
    </form>
  );
}
