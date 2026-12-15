"use client";

import type { ReactNode } from "react";
import { Button } from "../adapters/ui";
import { useTranslation } from "../i18n";
import { formHasReviewPage, ReservedGroupIds, useFormFlow } from "../adapters/flow";
import type { Language } from "../types";

const focusFormHeading = () => {
  requestAnimationFrame(() => {
    const heading = document.querySelector<HTMLElement>("form h2, h1");
    heading?.focus();
  });
};

export function BackButtonGroup({
  language,
  children,
  icon,
  onNavigate,
}: {
  language: Language;
  children?: ReactNode;
  icon?: ReactNode;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation("form-builder");
  const { currentGroup, getPreviousGroup, setGroup } = useFormFlow();
  if (
    !currentGroup ||
    currentGroup === ReservedGroupIds.START ||
    currentGroup === ReservedGroupIds.REVIEW ||
    currentGroup === ReservedGroupIds.END
  ) {
    return null;
  }

  return (
    <Button
      type="button"
      theme="secondary"
      className="group mr-4"
      dataTestId="backButtonGroup"
      onClick={() => {
        setGroup(getPreviousGroup(currentGroup));
        onNavigate?.();
        focusFormHeading();
      }}
    >
      {icon}
      {children ?? t("goBack", { lng: language })}
    </Button>
  );
}

export function NextButtonGroup({
  language,
  validate,
  onValidationError,
  onNavigate,
  fallback,
  exitHref,
}: {
  language: Language;
  validate?: () => boolean | Record<string, unknown> | Promise<boolean | Record<string, unknown>>;
  onValidationError?: () => void;
  onNavigate?: (nextGroup: string) => void;
  fallback?: ReactNode;
  exitHref?: string | (() => string | undefined);
}) {
  const { t } = useTranslation("form-builder");
  const { currentGroup, formRecord, handleNextAction, hasNextAction, isOffBoard } = useFormFlow();
  if (
    !currentGroup ||
    currentGroup === ReservedGroupIds.REVIEW ||
    currentGroup === ReservedGroupIds.END ||
    !hasNextAction(currentGroup) ||
    !formHasReviewPage(formRecord)
  ) {
    return <>{fallback}</>;
  }

  if (isOffBoard(currentGroup)) {
    const href = typeof exitHref === "function" ? exitHref() : exitHref;
    return href ? (
      <a className="gc-button gc-button--primary" href={href}>
        {t("exit", { lng: language })}
      </a>
    ) : (
      <>{fallback}</>
    );
  }

  return (
    <Button
      dataTestId="nextButton"
      aria-label={t("next", { lng: language })}
      onClick={async () => {
        const validation = await validate?.();
        if (
          validation === false ||
          (validation && typeof validation === "object" && Object.keys(validation).length > 0)
        ) {
          onValidationError?.();
          return;
        }
        const nextGroup = handleNextAction();
        if (nextGroup) onNavigate?.(nextGroup);
        focusFormHeading();
      }}
    >
      {t("next", { lng: language })}
    </Button>
  );
}
