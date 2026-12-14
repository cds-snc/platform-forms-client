"use client";
import { useCallback, useEffect, useRef } from "react";
import { useResponsesApp } from "../context";
import type { FileSystemDirectoryHandle } from "native-file-system-adapter";
import { Button } from "@clientComponents/globals";
import { useResponsesContext } from "../context/ResponsesContext";
import { DirectoryPicker } from "./DirectoryPicker";
import { LinkButton } from "@root/components/serverComponents/globals/Buttons/LinkButton";
import { toast } from "../../../components/shared/Toast";
import { LocationSelected } from "../components/Toasts";
import { getStepOf } from "../lib/getStepOf";
import { FocusHeader } from "@root/app/(gcforms)/[locale]/(support)/components/client/FocusHeader";
import { verifyPermission } from "../lib/fileSystemHelpers";
import { NotAllowedError } from "../components/Toasts";
import { LOGS_FOLDER, SOURCE_FOLDER } from "../lib/constants";

export const SelectLocation = ({ locale, id }: { locale: string; id: string }) => {
  const { t, router, searchParams } = useResponsesApp();
  const { directoryHandle, setDirectoryHandle, logger } = useResponsesContext();
  const focusContinueAfterDirectorySelection = useRef(false);

  const setDirectory = useCallback(
    async (handle: FileSystemDirectoryHandle | null) => {
      if (!handle) {
        return;
      }

      // Verify permission for the selected directory before persisting
      const ok = await verifyPermission(handle, "readwrite");

      if (!ok) {
        // for debugging -- check read permission separately this will log to the console
        await verifyPermission(handle, "read");
        toast.error(<NotAllowedError />, "error-persistent");
        return;
      }

      focusContinueAfterDirectorySelection.current = true;
      setDirectoryHandle(handle);
      toast.success(<LocationSelected directoryName={handle.name} />, "wide");

      const sourceDirectoryHandle = await handle.getDirectoryHandle(SOURCE_FOLDER, {
        create: true,
      });

      const logsDirectoryHandle = await sourceDirectoryHandle.getDirectoryHandle(LOGS_FOLDER, {
        create: true,
      });
      logger.setDirectoryHandle(logsDirectoryHandle);
      logger.info(`Directory selected for response downloads: ${handle.name}`);
    },
    [logger, setDirectoryHandle]
  );

  useEffect(() => {
    if (!directoryHandle || !focusContinueAfterDirectorySelection.current) {
      return;
    }

    focusContinueAfterDirectorySelection.current = false;
    // Let the page heading's initial focus complete before moving focus to Continue.
    const timeout = window.setTimeout(() => {
      document.getElementById("continue-button")?.focus();
    }, 50);

    return () => window.clearTimeout(timeout);
  }, [directoryHandle]);

  const handleNext = () => {
    router.push(`/${locale}/form-builder/${id}/responses-pilot/format`);
  };

  useEffect(() => {
    const shouldReset = searchParams?.get("reset") === "true";
    if (!shouldReset) return;
    logger.info("Directory selection reset");
    setDirectoryHandle(null);

    // remove reset param without adding history
    const cleanUrl = `/${locale}/form-builder/${id}/responses-pilot/location`;
    router.replace(cleanUrl);
  }, [id, locale, logger, router, searchParams, setDirectoryHandle]);

  return (
    <div>
      <div className="mb-4" data-testid="step-indicator">
        {t("stepOf", getStepOf("location"))}
      </div>
      <FocusHeader headingTag="h2" dataTestId="location-page-title">
        {t("locationPage.title")}
      </FocusHeader>
      <p className="mt-2 mb-4 font-bold">{t("locationPage.subheading")}</p>
      <p className="mb-6 text-sm text-slate-700">{t("locationPage.detail")}</p>

      {!directoryHandle && (
        <div className="mb-8">
          <DirectoryPicker onPick={setDirectory} />
        </div>
      )}

      <div className="flex flex-row gap-4">
        <LinkButton.Secondary
          href={`/${locale}/form-builder/${id}/responses-pilot/load-key?reset=true`}
          data-testid="back-button"
        >
          {t("backButton")}
        </LinkButton.Secondary>
        <Button
          id="continue-button"
          data-testid="continue-button"
          theme="primary"
          disabled={!directoryHandle}
          onClick={handleNext}
        >
          {t("continueButton")}
        </Button>
      </div>
    </div>
  );
};
