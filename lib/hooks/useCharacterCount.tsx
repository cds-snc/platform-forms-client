"use client";
import { useCallback } from "react";
import { useTranslation } from "@i18n/client";
import { getDescribedByIds, getErrorMessageId } from "@lib/a11yHelpers";

interface UseCharacterCountOptions {
  maxLength?: number;
  id: string;
  lang?: string;
  value: unknown;
  hasCountError?: boolean;
}

interface UseCharacterCountReturn {
  hasCharacterError: boolean;
  ariaDescribedByIds: (hasError: boolean, ariaDescribedBy?: string) => Record<string, string>;
  CharacterCountDisplay: React.FC;
}

export const useCharacterCount = ({
  maxLength,
  id,
  lang,
  value,
  hasCountError: hasCharacterError = false,
}: UseCharacterCountOptions): UseCharacterCountReturn => {
  const { t } = useTranslation("common", { lng: lang });

  const getExceededMessage = useCallback(
    (count: number) => t("formElements.characterCount.exceeded", { count }),
    [t]
  );

  const remainingCharacters = (maxLength ?? 0) - (typeof value === "string" ? value.length : 0);

  const hasCharacterLimit = Boolean(maxLength);

  // Show the remaining count when less than 25% of the character allowance is left,
  // including zero. Once the limit is exceeded, show "over the limit" feedback instead.
  const showRemaining =
    hasCharacterLimit && remainingCharacters < (maxLength ?? 0) * 0.25 && remainingCharacters >= 0;

  const showExceeded = hasCharacterLimit && remainingCharacters < 0 && !hasCharacterError;

  const ariaDescribedByIds = useCallback(
    (hasError: boolean, ariaDescribedBy?: string): Record<string, string> => {
      const characterCountMessageId =
        showRemaining || showExceeded ? `characterCountMessage${id}` : undefined;
      const describedBy = getDescribedByIds(
        hasError ? getErrorMessageId(id) : undefined,
        characterCountMessageId,
        ariaDescribedBy
      );
      return describedBy ? { "aria-describedby": describedBy } : {};
    },
    [showRemaining, showExceeded, id]
  );

  const CharacterCountDisplay = useCallback(() => {
    if (!showRemaining && !showExceeded) return null;

    return (
      <div id={"characterCountMessage" + id} className="gc-error-message" aria-live="polite">
        {showRemaining &&
          t("formElements.characterCount.remaining", { count: remainingCharacters })}
        {showExceeded && getExceededMessage(Math.abs(remainingCharacters))}
      </div>
    );
  }, [showRemaining, showExceeded, id, remainingCharacters, t, getExceededMessage]);

  return {
    hasCharacterError,
    ariaDescribedByIds,
    CharacterCountDisplay,
  };
};
