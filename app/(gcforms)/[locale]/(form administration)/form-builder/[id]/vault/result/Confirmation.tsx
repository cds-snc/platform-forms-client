"use client";
import { useCallback, useState } from "react";
import { Button } from "@root/components/clientComponents/globals";
import { useResponsesContext } from "../context/ResponsesContext";
import { useResponsesApp } from "../context";
import { Responses } from "../Responses";
import { CheckForResponsesButton } from "../components/CheckForResponsesButton";
import { FocusHeader } from "@root/app/(gcforms)/[locale]/(support)/components/client/FocusHeader";

export const Confirmation = ({ locale, id }: { locale: string; id: string }) => {
  const { t, router } = useResponsesApp();

  const {
    resetProcessingCompleted,

    hasError,
    setHasError,
    hasMaliciousAttachments,

    processedSubmissionsCount,
  } = useResponsesContext();

  const handleNext = useCallback(() => {
    resetProcessingCompleted();
    setHasError(false);
    router.push(`/${locale}/form-builder/${id}/vault/confirm`);
  }, [resetProcessingCompleted, setHasError]);

  const handleGoBack = () => {
    router.push(`/${locale}/form-builder/${id}/vault?reset=true`);
  };

  return (
    <div>
      <p className="mb-0 text-base">
        {hasError
          ? processedSubmissionsCount > 0
            ? t("confirmationPage.partialSuccessTitle")
            : t("confirmationPage.errorTitle")
          : t("confirmationPage.successTitle")}
      </p>
      <FocusHeader headingTag="h2" dataTestId="confirmation-page-title">
        {(() => {
          // If error occurred with no successful downloads, show error message
          if (hasError && processedSubmissionsCount === 0) {
            return t("confirmationPage.errorOccurred");
          }

          const count = processedSubmissionsCount || 0;
          const formatted = new Intl.NumberFormat(locale).format(count);
          const key =
            count === 1
              ? "confirmationPage.downloadedResponsesOne"
              : "confirmationPage.downloadedResponsesOther";
          return t(key, { count, formattedCount: formatted });
        })()}
      </FocusHeader>

      {hasMaliciousAttachments && (
        <div className="mb-8 bg-yellow-50 p-4">
          <h3>
            <span role="img">📎</span> {t("confirmationPage.maliciousAttachmentsWarningTitle")}
          </h3>
          <p>{t("confirmationPage.maliciousAttachmentsWarningBody")}</p>
        </div>
      )}
      <div className="flex flex-row gap-4">
        <Button theme="secondary" onClick={handleGoBack}>
          {t("backToStart")}
        </Button>
        <Button theme="primary" onClick={handleNext} data-testid="continue-button">
          {t("continueButton")}
        </Button>
      </div>
    </div>
  );
};
