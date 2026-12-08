"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useResponsesApp } from "../context";
import { useResponsesContext } from "../context/ResponsesContext";
import MapleLeafLoader from "@root/components/clientComponents/icons";
import { Button } from "@root/components/clientComponents/globals";
import { INTERRUPT_CLEANUP_DELAY_MS } from "../lib/constants";
import { FocusHeader } from "@root/app/(gcforms)/[locale]/(support)/components/client/FocusHeader";

export const ProcessingDownloads = ({ locale, id }: { locale: string; id: string }) => {
  const { t, router } = useResponsesApp();

  const [isNavigating, setIsNavigating] = useState(false);
  const isMountedRef = useRef(false);
  const isInterruptedRef = useRef(false);

  const {
    processingCompleted,
    resetProcessingCompleted,
    setInterrupt,
    logger,
    processedSubmissionsCount,
    resetProcessedSubmissionsCount,
  } = useResponsesContext();

  useEffect(() => {
    if (processingCompleted) {
      const timer = setTimeout(() => {
        resetProcessedSubmissionsCount();

        router.push(`/${locale}/form-builder/${id}/vault/confirm`);

        resetProcessingCompleted();
      }, 2000); // 2 seconds delay

      return () => clearTimeout(timer); // Cleanup on unmount or if processingCompleted changes
    }
  }, [
    id,
    locale,
    processingCompleted,
    resetProcessedSubmissionsCount,
    resetProcessingCompleted,
    router,
  ]);

  useEffect(() => {
    setTimeout(() => {
      isMountedRef.current = true;
    }, 100);

    return () => {
      if (isMountedRef.current) {
        if (!isInterruptedRef.current && !processingCompleted) {
          logger.warn("ProcessingDownloads unmounted, interrupting processing.");
          setInterrupt(true);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInterrupt = useCallback(async () => {
    if (isNavigating) return; // Prevent double-click

    logger.info("User initiated interrupt of processing.");
    setIsNavigating(true);
    setInterrupt(true);
    isInterruptedRef.current = true;
    resetProcessingCompleted();
    resetProcessedSubmissionsCount();

    // Wait for async operations to see the interrupt and cleanup
    await new Promise((resolve) => setTimeout(resolve, INTERRUPT_CLEANUP_DELAY_MS));

    // Now navigate
    router.push(`/${locale}/form-builder/${id}/vault`);
  }, [
    isNavigating,
    logger,
    setInterrupt,
    resetProcessingCompleted,
    resetProcessedSubmissionsCount,
    router,
    locale,
    id,
  ]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <FocusHeader headingTag="h2" dataTestId="processing-page-title">
            {t("processingPage.processingTitle")}
          </FocusHeader>
          <div aria-live="polite" role="status">
            {processedSubmissionsCount ? (
              <>
                {/* Visual message — hidden from assistive tech */}
                <p className="mb-4 text-xl" aria-hidden="true">
                  {t("processingPage.processingSubmission", {
                    submissionId: processedSubmissionsCount,
                  })}
                </p>

                {/* Screen-reader only: announce a generic 'please wait' message */}
                <p className="sr-only">{t("processingPage.pleaseWait")}</p>
              </>
            ) : (
              <p className="mb-4 text-xl">{t("processingPage.pleaseWait")}</p>
            )}
          </div>
          <p className="mb-8">{t("processingPage.note")}</p>
          <Button
            theme="secondary"
            onClick={handleInterrupt}
            disabled={isNavigating}
            data-testid="cancel-download"
          >
            {isNavigating ? t("processingPage.cancellingButton") : t("processingPage.cancelButton")}
          </Button>
        </div>
        <MapleLeafLoader />
      </div>
    </div>
  );
};
