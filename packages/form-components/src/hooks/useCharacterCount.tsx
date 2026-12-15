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
  const used = typeof value === "string" ? value.length : 0;
  const remaining = (maxLength ?? 0) - used;
  const hasLimit = Boolean(maxLength);
  const exceeded = hasLimit && remaining < 0;
  const nearLimit = hasLimit && remaining >= 0 && remaining < (maxLength ?? 0) * 0.25;
  const hasCharacterError = exceeded && Boolean(error);
  const message =
    t("formElements.characterCount.exceeded", {
      count: Math.abs(remaining),
      question: questionLabel,
    }) || `${Math.abs(remaining)} characters over the limit`;

  const updateCharacterError = (nextValue: string) => {
    if (!maxLength || nextValue.length <= maxLength) {
      if (hasCharacterError) setError(undefined);
      return;
    }
    setError(message);
  };

  const ariaDescribedByIds = useCallback(
    (hasError: boolean, ariaDescribedBy?: string) => {
      const describedBy = getDescribedByIds(
        hasError ? getErrorMessageId(id) : undefined,
        nearLimit || exceeded ? `characterCountMessage${id}` : undefined,
        ariaDescribedBy
      );
      return describedBy ? { "aria-describedby": describedBy } : {};
    },
    [exceeded, id, nearLimit]
  );

  const CharacterCountDisplay = () => {
    if (!nearLimit && !exceeded) return null;
    return (
      <div id={`characterCountMessage${id}`} className="gc-error-message" aria-live="polite">
        {nearLimit ? t("formElements.characterCount.remaining", { count: remaining }) : message}
      </div>
    );
  };

  return { updateCharacterError, hasCharacterError, ariaDescribedByIds, CharacterCountDisplay };
};
