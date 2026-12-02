import { useState, useEffect } from "react";
import { Button } from "@clientComponents/globals";
import { useResponsesApp } from "../context";
import { useResponsesContext } from "../context/ResponsesContext";

export const ResponseActionButtons = () => {
  const { t, router } = useResponsesApp();
  const { retrieveResponses, resetState, locale, formId, localVault } = useResponsesContext();
  const [existingResponses, setExistingResponses] = useState(false);

  useEffect(() => {
    if (localVault) {
      localVault.getAvailableVersions().then((versionObject) => {
        const versions = Object.keys(versionObject);
        if (versions.length) {
          setExistingResponses(true);
        }
      });
    }
  });

  const handleBack = () => {
    resetState();
    router.push(`/${locale}/form-builder/${formId}/vault`);
  };

  const handleNext = async () => {
    // clean api client state before proceeding

    retrieveResponses();

    router.push(`/${locale}/form-builder/${formId}/vault/processing`);
  };

  const handleExisting = async () => {
    router.push(`/${locale}/form-builder/${formId}/vault/format`);
  };
  const handleDownloaded = async () => {
    router.push(`/${locale}/form-builder/${formId}/vault/confirm`);
  };

  return (
    <div className="mt-8 flex flex-row gap-4">
      <Button theme="secondary" onClick={handleBack} data-testid="back-to-start-button">
        {t("backToStart")}
      </Button>

      {existingResponses ? (
        <>
          <Button theme="secondary" onClick={handleExisting} data-testid="back-to-start-button">
            Process Existing
          </Button>
          <Button
            theme="secondary"
            onClick={handleDownloaded}
            data-testid="confirm-responses-button"
          >
            Confirm Downloaded
          </Button>
        </>
      ) : (
        <Button theme="primary" onClick={handleNext} data-testid="continue-button">
          {t("continueButton")}
        </Button>
      )}
    </div>
  );
};
