import { Button } from "@clientComponents/globals";
import { useResponsesApp } from "../context";
import { useResponsesContext } from "../context/ResponsesContext";
import { CheckForResponsesButton } from "../components/CheckForResponsesButton";

export const ResponseActionButtons = () => {
  const { t, router } = useResponsesApp();
  const {
    apiClient,
    newFormSubmissions,
    processResponses,
    retrieveResponses,
    resetState,
    locale,
    formId,
    responseVersions,
    activeSelectedVersion,
  } = useResponsesContext();

  const handleBack = () => {
    resetState();
    router.push(`/${locale}/form-builder/${formId}/vault`);
  };

  const handleNext = async () => {
    // clean api client state before proceeding
    const initialResponses = await retrieveResponses();

    processResponses(initialResponses);

    router.push(`/${locale}/form-builder/${formId}/vault/processing`);
  };

  return (
    <div className="mt-8 flex flex-row gap-4">
      <Button theme="secondary" onClick={handleBack} data-testid="back-to-start-button">
        {t("backToStart")}
      </Button>

      {apiClient && newFormSubmissions && newFormSubmissions.length === 0 ? (
        <CheckForResponsesButton />
      ) : (
        <Button
          theme="primary"
          disabled={Boolean(
            !apiClient ||
            (newFormSubmissions && newFormSubmissions.length === 0) ||
            (responseVersions && responseVersions.length > 1 && !activeSelectedVersion)
          )}
          onClick={handleNext}
          data-testid="continue-button"
        >
          {t("continueButton")}
        </Button>
      )}
    </div>
  );
};
