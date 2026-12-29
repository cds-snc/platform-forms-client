"use client";

import { useCallback } from "react";
import { getDescribedByIds, getErrorMessageId } from "../a11y";
import { useTranslation } from "../i18n";

interface UseWordCountOptions {
  maxWords?: number;
  id: string;
  lang?: string;
  value: unknown;
  error?: string;
  setError: (error: string | undefined) => void;
  questionLabel?: string;
}

const countWords = (value: string) => (value.trim() ? value.trim().split(/\s+/).length : 0);

export const useWordCount = ({
  maxWords,
  id,
  lang,
  value,
  error,
  setError,
  questionLabel,
}: UseWordCountOptions) => {
  const { t } = useTranslation("common", { lng: lang === "fr" ? "fr" : "en" });
  const remaining = (maxWords ?? 0) - (typeof value === "string" ? countWords(value) : 0);
  const hasLimit = Boolean(maxWords);
  const exceeded = hasLimit && remaining < 0;
  const nearLimit = hasLimit && remaining >= 0 && remaining < (maxWords ?? 0) * 0.25;
  const hasWordError = exceeded && Boolean(error);
  const message =
    t("formElements.wordCount.exceeded", {
      count: Math.abs(remaining),
      question: questionLabel,
    }) || `${Math.abs(remaining)} words over the limit`;

  const updateWordError = (nextValue: string) => {
    if (!maxWords) return;
    const overflow = countWords(nextValue) - maxWords;
    setError(overflow > 0 ? message : undefined);
  };

  const ariaDescribedByIds = useCallback(
    (hasError: boolean, ariaDescribedBy?: string) => {
      const describedBy = getDescribedByIds(
        hasError ? getErrorMessageId(id) : undefined,
        nearLimit || exceeded ? `wordCountMessage${id}` : undefined,
        ariaDescribedBy
      );
      return describedBy ? { "aria-describedby": describedBy } : {};
    },
    [exceeded, id, nearLimit]
  );

  const WordCountDisplay = () => {
    if (!nearLimit && !exceeded) return null;
    return (
      <div id={`wordCountMessage${id}`} className="gc-error-message" aria-live="polite">
        {nearLimit ? t("formElements.wordCount.remaining", { count: remaining }) : message}
      </div>
    );
  };

  return { updateWordError, hasWordError, ariaDescribedByIds, WordCountDisplay };
};
