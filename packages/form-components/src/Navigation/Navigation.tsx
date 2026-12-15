"use client";

import type { ReactNode } from "react";
import { Button, themes } from "../adapters/ui";
import { cn } from "../utils";
import { useTranslation } from "../i18n";
import { formHasReviewPage, ReservedGroupIds, useOptionalFormFlow } from "../adapters/flow";
import type { Language } from "../types";
import type { PublicFormRecord, GroupsType } from "@gcforms/types";

export interface FormNavigationAdapter {
  formRecord: PublicFormRecord;
  groups: GroupsType;
  currentGroup: string | null;
  setGroup: (groupId: string | null) => void;
  getPreviousGroup: (groupId: string) => string;
  handleNextAction: () => string | null | void;
  hasNextAction: (groupId: string) => boolean;
  isOffBoard: (groupId: string) => boolean;
}

const focusFormHeading = () => {
  setTimeout(() => {
    const heading =
      document.querySelector<HTMLElement>("form h2") ?? document.querySelector<HTMLElement>("h1");
    heading?.focus();
  }, 40);
};

export function BackButtonGroup({
  language,
  children,
  icon,
  onNavigate,
  navigation,
}: {
  language: Language;
  children?: ReactNode;
  icon?: ReactNode;
  onNavigate?: () => void;
  navigation?: FormNavigationAdapter;
}) {
  const { t } = useTranslation("form-builder");
  const context = useOptionalFormFlow();
  const flow = navigation ?? context;
  if (!flow) throw new Error("BackButtonGroup requires FormFlowProvider or navigation.");
  const { currentGroup, getPreviousGroup, setGroup } = flow;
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
  navigation,
  onBeforeNext,
  children,
  icon,
}: {
  language: Language;
  validate?: () => boolean | Record<string, unknown> | Promise<boolean | Record<string, unknown>>;
  onValidationError?: () => void;
  onNavigate?: (nextGroup: string) => void;
  fallback?: ReactNode;
  exitHref?: string | (() => string | undefined);
  navigation?: FormNavigationAdapter;
  onBeforeNext?: () => void | Promise<void>;
  children?: ReactNode;
  icon?: ReactNode;
}) {
  const { t } = useTranslation("form-builder");
  const context = useOptionalFormFlow();
  const flow = navigation ?? context;
  if (!flow) throw new Error("NextButtonGroup requires FormFlowProvider or navigation.");
  const { currentGroup, formRecord, handleNextAction, hasNextAction, isOffBoard } = flow;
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
      <a className={cn(themes.base, themes.primary)} href={href}>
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
        await onBeforeNext?.();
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
      {children ?? t("next", { lng: language })}
      {icon}
    </Button>
  );
}
