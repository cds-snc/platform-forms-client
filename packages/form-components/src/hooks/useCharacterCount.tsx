"use client";

import { useCallback } from "react";
import { getDescribedByIds, getErrorMessageId } from "../a11y";
import { useTranslation } from "../i18n";

interface UseCharacterCountOptions {
  maxLength?: number;
  id: string;
  lang?: string;
  value: unknown;
  error?: string;
  setError: (error: string | undefined) => void;
  questionLabel?: string;
}

export const useCharacterCount = ({
  maxLength,
  id,
  lang,
  value,
  error,
  setError,
  questionLabel,
}: UseCharacterCountOptions) => {
  const { t } = useTranslation("common", { lng: lang === "fr" ? "fr" : "en" });
  const remaining = (maxLength ?? 0) - (typeof value === "string" ? value.length : 0);
  const hasLimit = Boolean(maxLength);
  const getMessage = useCallback(
    (count: number) => t("formElements.characterCount.exceeded", { count }),
    [t]
  );
  const formatError = (message: string) =>
    questionLabel ? `${message.replace(/\.$/, "")}: ${questionLabel}` : message;
  const characterError = formatError(getMessage(Math.abs(remaining)));
  const hasCharacterError = hasLimit && remaining < 0 && error === characterError;
  const nearLimit = hasLimit && remaining >= 0 && remaining < (maxLength ?? 0) * 0.25;
  const showExceeded = hasLimit && remaining < 0 && !hasCharacterError;
  const rowIndex = id.includes(".") ? Number(id.split(".")[1]) : Number.NaN;
  const entryNumber = Number.isInteger(rowIndex) && rowIndex >= 0 ? rowIndex + 1 : undefined;
  const errorQuestion =
    entryNumber === undefined
      ? questionLabel
      : t("input-validation.error-list.entry-question", {
          count: entryNumber,
          question: questionLabel,
        });
  const requiredError = t("input-validation.error-list.default", { question: errorQuestion });
  const hasRequiredError = error === requiredError;

  const updateCharacterError = (nextValue: string) => {
    if ((!hasCharacterError && !hasRequiredError) || !maxLength) return;
    const exceeded = nextValue.length - maxLength;
    if (hasRequiredError && exceeded <= 0) return;
    setError(exceeded > 0 ? formatError(getMessage(exceeded)) : undefined);
  };

  const ariaDescribedByIds = useCallback(
    (hasError: boolean, ariaDescribedBy?: string) => {
      const describedBy = getDescribedByIds(
        hasError ? getErrorMessageId(id) : undefined,
        nearLimit || showExceeded ? `characterCountMessage${id}` : undefined,
        ariaDescribedBy
      );
      return describedBy ? { "aria-describedby": describedBy } : {};
    },
    [id, nearLimit, showExceeded]
  );

  const CharacterCountDisplay = useCallback(() => {
    if (!nearLimit && !showExceeded) return null;
    return (
      <div id={`characterCountMessage${id}`} className="gc-error-message" aria-live="polite">
        {nearLimit
          ? t("formElements.characterCount.remaining", { count: remaining })
          : getMessage(Math.abs(remaining))}
      </div>
    );
  }, [getMessage, id, nearLimit, remaining, showExceeded, t]);

  return { updateCharacterError, hasCharacterError, ariaDescribedByIds, CharacterCountDisplay };
};
