import { Button } from "@clientComponents/globals";
import { useResponsesApp } from "../context";
import { useResponsesContext } from "../context/ResponsesContext";

export const ResponseActionButtons = () => {
  const { t, router } = useResponsesApp();
  const { resetState, locale, formId } = useResponsesContext();

  const handleBack = () => {
    resetState();
    router.push(`/${locale}/form-builder/${formId}/vault`);
  };

  const handleNext = async () => {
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

      <Button theme="secondary" onClick={handleDownloaded} data-testid="confirm-responses-button">
        Confirm Downloaded
      </Button>

      <Button theme="primary" onClick={handleNext} data-testid="continue-button">
        {t("continueButton")}
      </Button>
    </div>
  );
};
