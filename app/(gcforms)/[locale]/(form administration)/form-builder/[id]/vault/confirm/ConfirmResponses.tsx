"use client";
import { useState } from "react";
import { Button } from "@root/components/clientComponents/globals";
import { useResponsesContext } from "../context/ResponsesContext";
import { useResponsesApp } from "../context";
import { useDropzone } from "react-dropzone";
import { Processing } from "./Processing";
import { verifyZipWithChecksums } from "../lib/confirm";
import { logMessage } from "@lib/logger";

export const ConfirmResponses = ({ locale, id }: { locale: string; id: string }) => {
  const { t, router } = useResponsesApp();
  const [processing, setProcessing] = useState(false);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [currentMode, setCurrentMode] = useState<"Validating" | "Confirming">("Validating");

  const { acceptedFiles, getRootProps, getInputProps } = useDropzone({
    accept: { "application/zip": [".zip"], "application/x-zip-compressed": [".zip"] },
    maxFiles: 1,
  });

  const file = acceptedFiles.map((file, index) => (
    <span key={index}>
      {file.path} - {file.size} bytes
    </span>
  ))[0];

  const { hasMaliciousAttachments, apiClient } = useResponsesContext();

  if (!apiClient) {
    throw new Error("Missing  api manager");
  }

  const handleGoBack = () => {
    router.push(`/${locale}/form-builder/${id}/vault?reset=true`);
  };

  const incrementConfirmedCount = () => {
    setConfirmedCount((prev) => prev + 1);
  };

  const setMode = (val: "Validating" | "Confirming") => {
    setCurrentMode(val);
  };

  const handleNext = async () => {
    setProcessing(true);
    setConfirmedCount(0);
    const result = await verifyZipWithChecksums(
      acceptedFiles[0],
      apiClient,
      incrementConfirmedCount,
      setMode
    );
    if (!result.valid) {
      logMessage.error(result.error);
      setProcessing(false);
    }
    // check if there are responses that could not be confirmed
    if (result.couldNotConfirm?.length > 0) {
      // Do something with the error messaging eventually
    }
    setProcessing(false);
    router.push(`/${locale}/form-builder/${id}/vault/result`);
  };

  if (processing) {
    return <Processing currentMode={currentMode} confirmedCount={confirmedCount} />;
  }

  return (
    <div>
      {/* <p className="mb-0 text-base">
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
      </FocusHeader> */}

      {hasMaliciousAttachments && (
        <div className="mb-8 bg-yellow-50 p-4">
          <h3>
            <span role="img">📎</span> {t("confirmationPage.maliciousAttachmentsWarningTitle")}
          </h3>
          <p>{t("confirmationPage.maliciousAttachmentsWarningBody")}</p>
        </div>
      )}

      <section className="pb-4">
        <div
          {...getRootProps({
            className: "h-24 border-2 border-dashed border-gray-600 rounded-xl",
          })}
        >
          <div className="flex h-full justify-center">
            <input {...getInputProps()} />
            <p>Drag and drop your response Zip file here, or click to select file</p>
          </div>
        </div>
        <aside className="pt-6">
          <span className="pr-4 font-bold">Selected File:</span>
          <span>{file}</span>
        </aside>
      </section>

      <div className="flex flex-row gap-4">
        <Button theme="secondary" onClick={handleGoBack}>
          {t("backToStart")}
        </Button>
        <Button theme="primary" onClick={handleNext} data-testid="continue-button" disabled={!file}>
          {t("continueButton")}
        </Button>
      </div>
    </div>
  );
};
