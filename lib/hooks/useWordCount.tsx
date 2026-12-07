"use client";
import { useCallback } from "react";
import { useTranslation } from "@i18n/client";
import { getDescribedByIds, getErrorMessageId } from "@lib/a11yHelpers";

interface UseWordCountOptions {
  maxWords?: number;
  id: string;
  lang?: string;
  value: unknown;
  hasCountError?: boolean;
}

interface UseWordCountReturn {
  hasWordError: boolean;
  ariaDescribedByIds: (hasError: boolean, ariaDescribedBy?: string) => Record<string, string>;
  WordCountDisplay: React.FC;
}

export const useWordCount = ({
  maxWords,
  id,
  lang,
  value,
  hasCountError = false,
}: UseWordCountOptions): UseWordCountReturn => {
  const { t } = useTranslation("common", { lng: lang });

  const getExceededMessage = useCallback(
    (count: number) => t("formElements.wordCount.exceeded", { count }),
    [t]
  );

  const countWords = (text: string): number => {
    return text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
  };

  const wordCount = typeof value === "string" ? countWords(value) : 0;

  const remainingWords = (maxWords ?? 0) - wordCount;

  const hasWordLimit = Boolean(maxWords);

  const hasWordError = hasWordLimit && remainingWords < 0 && hasCountError;

  const showRemaining =
    hasWordLimit && remainingWords < (maxWords ?? 0) * 0.25 && remainingWords >= 0;

  const showExceeded = hasWordLimit && remainingWords < 0 && !hasWordError;

  const ariaDescribedByIds = useCallback(
    (hasError: boolean, ariaDescribedBy?: string): Record<string, string> => {
      const wordCountMessageId =
        showRemaining || showExceeded ? `wordCountMessage${id}` : undefined;
      const describedBy = getDescribedByIds(
        hasError ? getErrorMessageId(id) : undefined,
        wordCountMessageId,
        ariaDescribedBy
      );
      return describedBy ? { "aria-describedby": describedBy } : {};
    },
    [showRemaining, showExceeded, id]
  );

  const WordCountDisplay = useCallback(() => {
    if (!showRemaining && !showExceeded) return null;

    return (
      <div id={"wordCountMessage" + id} className="gc-error-message" aria-live="polite">
        {showRemaining && t("formElements.wordCount.remaining", { count: remainingWords })}
        {showExceeded && getExceededMessage(Math.abs(remainingWords))}
      </div>
    );
  }, [showRemaining, showExceeded, id, remainingWords, t, getExceededMessage]);

  return {
    hasWordError,
    ariaDescribedByIds,
    WordCountDisplay,
  };
};
