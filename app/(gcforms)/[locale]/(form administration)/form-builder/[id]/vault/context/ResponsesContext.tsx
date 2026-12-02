"use client";

import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useRef,
  useEffect,
  useMemo,
  type Dispatch,
  type SetStateAction,
} from "react";

import { NewFormSubmission, PrivateApiKey } from "../lib/types";
import { GCFormsApiClient } from "../lib/apiClient";
import { toast } from "../../../components/shared/Toast";
import { useTranslation } from "@root/i18n/client";
import {
  ErrorRetreivingSubmissions,
  TemplateFailed,
  FileWriteError,
  InvalidStateError as InvalidStateErrorToast,
  QuotaExceededError as QuotaExceededErrorToast,
  NotAllowedError as NotAllowedErrorToast,
} from "../components/Toasts";
import { HTML_DOWNLOAD_FOLDER } from "../lib/constants";
import { ResponseDownloadLogger } from "../lib/logger";
import { processResponsesToZip } from "../lib/processResponse";
import { importPrivateKeyDecrypt } from "../lib/utils";
import { formatDuration } from "../lib/formatDuration";
import { EncryptedVault } from "../lib/localVault";
import { fetchNewSubmissions, newResponsesExist } from "../actions";
import { StartFromExclusiveResponse, VaultSubmissionOverview } from "@lib/types";
import { chunkArray } from "@lib/utils";
import { downloadResponse } from "../lib/processResponse";
// Singleton logger instance
const responseLogger = new ResponseDownloadLogger();

interface ResponsesContextType {
  locale: string;
  formId: string;
  isCompatible: boolean;
  privateApiKey: PrivateApiKey | null;
  setPrivateApiKey: Dispatch<SetStateAction<PrivateApiKey | null>>;
  apiClient: GCFormsApiClient | null;
  setApiClient: Dispatch<SetStateAction<GCFormsApiClient | null>>;
  retrieveResponses: () => Promise<void>;
  checkForNewResponses: () => Promise<boolean>;
  processedSubmissionsCount: number;
  incrementProcessedSubmissionsCount: () => void;
  resetProcessedSubmissionsCount: () => void;
  setProcessedSubmissionsCount: (count: number) => void;
  processResponses: (
    initialSubmissions?: NewFormSubmission[],
    format?: "csv" | "html"
  ) => Promise<void>;
  processingCompleted: boolean;
  resetProcessingCompleted: () => void;
  hasError: boolean;
  setHasError: Dispatch<SetStateAction<boolean>>;
  selectedFormat: string;
  setSelectedFormat: Dispatch<SetStateAction<string>>;
  selectedVersion: string | null;
  setSelectedVersion: Dispatch<SetStateAction<string | null>>;
  interrupt: boolean;
  setInterrupt: Dispatch<SetStateAction<boolean>>;
  currentSubmissionId: string | null;
  hasMaliciousAttachments: boolean;
  setHasMaliciousAttachments: Dispatch<SetStateAction<boolean>>;
  setCurrentSubmissionId: Dispatch<SetStateAction<string | null>>;
  resetState: () => void;
  logger: ResponseDownloadLogger;
  localVault: EncryptedVault | null;
}

const ResponsesContext = createContext<ResponsesContextType | undefined>(undefined);

export const ResponsesProvider = ({
  locale,
  formId,
  children,
}: {
  locale: string;
  formId: string;
  children: ReactNode;
}) => {
  const [isCompatible] = useState(
    () => typeof window !== "undefined" && "storage" in window.navigator
  );
  const [privateApiKey, setPrivateApiKey] = useState<PrivateApiKey | null>(null);
  const [apiClient, setApiClient] = useState<GCFormsApiClient | null>(null);
  const [localVault, setLocalVault] = useState<EncryptedVault | null>(null);
  const [newFormSubmissions, setNewFormSubmissions] = useState<VaultSubmissionOverview[] | null>(
    null
  );
  const [processingCompleted, setProcessingCompleted] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string>("");
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const [currentSubmissionId, setCurrentSubmissionId] = useState<string | null>(null);
  const [hasMaliciousAttachments, setHasMaliciousAttachments] = useState<boolean>(false);
  const [processedSubmissionsCount, setProcessedSubmissionsCountState] = useState<number>(0);
  const processedSubmissionsCountRef = useRef<number>(0);

  const [isProcessingInterrupted, setIsProcessingInterrupted] = useState(false);
  const interruptRef = useRef<boolean>(false);

  const { t } = useTranslation("my-forms");

  const setInterrupt: Dispatch<SetStateAction<boolean>> = useCallback(
    (value) => {
      const nextValue =
        typeof value === "function"
          ? (value as (v: boolean) => boolean)(isProcessingInterrupted)
          : value;

      setIsProcessingInterrupted(nextValue);

      // Sync ref with state value
      interruptRef.current = nextValue;
    },
    [isProcessingInterrupted]
  );

  const incrementProcessedSubmissionsCount = useCallback(() => {
    setProcessedSubmissionsCountState((prev) => prev + 1);
    processedSubmissionsCountRef.current += 1;
  }, []);

  const resetProcessedSubmissionsCount = useCallback(() => {
    setProcessedSubmissionsCountState(0);
    processedSubmissionsCountRef.current = 0;
  }, []);

  const setProcessedSubmissionsCount = useCallback((count: number) => {
    setProcessedSubmissionsCountState(count);
    processedSubmissionsCountRef.current = count;
  }, []);

  useEffect(() => {
    if (apiClient && privateApiKey?.key) {
      // Import decryption key once
      importPrivateKeyDecrypt(privateApiKey.key)
        .then(async (decryptionKey) => {
          return EncryptedVault.init(decryptionKey, apiClient.getFormId());
        })
        .then((vault) => {
          setLocalVault(vault);
        });
    }
  }, [apiClient, privateApiKey]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Abort any in-flight requests on unmount
      if (interruptRef.current) {
        interruptRef.current = false;
      }
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (_event: BeforeUnloadEvent) => {
      if (!processingCompleted) {
        responseLogger.warn("Window unloading, interrupting processing if active.");
        setInterrupt(true);
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [processingCompleted, setInterrupt]);

  const checkForNewResponses = useCallback(async () => {
    const result = await newResponsesExist(formId);
    if (typeof result === "object" && "error" in result) {
      throw new Error(result.error);
    }
    return result;
  }, [formId]);

  const retrieveResponses = useCallback(async () => {
    if (!apiClient || !privateApiKey || !localVault) {
      throw new Error("Could not retrieve responses, missing requirement");
    }

    setProcessingCompleted(false);

    responseLogger.info("Retrieving new form submissions");
    let lastProcessedKey = undefined;

    let totalFetched = 0;

    try {
      while (lastProcessedKey !== null) {
        // eslint-disable-next-line no-await-in-loop
        const response = await fetchNewSubmissions({
          formId: apiClient.getFormId(),
          lastKey: lastProcessedKey ?? null,
        });
        if ("error" in response) {
          throw new Error(response.error);
        }
        const { submissions, startFromExclusiveResponse } = response;
        if (startFromExclusiveResponse) {
          lastProcessedKey = startFromExclusiveResponse;
        } else {
          lastProcessedKey = null;
        }

        const chunks = chunkArray(submissions, 5);
        for (const chunk of chunks) {
          // eslint-disable-next-line no-await-in-loop
          await Promise.all(
            chunk.map((submission) =>
              downloadResponse({
                apiClient,
                localVault,
                responseName: submission.name,
                logger: responseLogger,
              }).then((result) =>
                localVault.addRecord({
                  ...result,
                  version: submission.version,
                  status: submission.status,
                })
              )
            )
          );
        }
        totalFetched += submissions.length;
      }

      setProcessedSubmissionsCount(totalFetched);
    } catch (error) {
      responseLogger.error("Error loading submissions:", error);

      toast.error(<ErrorRetreivingSubmissions />, "wide");
    } finally {
      setProcessingCompleted(true);
    }
  }, [apiClient, privateApiKey, setProcessedSubmissionsCount, localVault]);

  const resetProcessingCompleted = useCallback(() => {
    setProcessingCompleted(false);
  }, []);

  const processResponses = useCallback(async () => {
    responseLogger.info("Beginning processing of form responses");

    if (!apiClient || !privateApiKey || !localVault) {
      throw new Error("Could not process responses, missing requirement");
    }

    // Timer start
    const startTime = Date.now();
    let sessionCompleted = false;

    // Reset interrupt state
    setInterrupt(false);
    setHasError(false);

    const formResponseIds = await localVault.getSubmissionIdsForVersion(1);

    responseLogger.info(
      `Processing ${formResponseIds.length} submissions for form ID ${formId} and version ${
        selectedVersion || 1
      }`
    );

    let formTemplate;
    try {
      formTemplate = await apiClient.getFormTemplate(
        selectedVersion ? parseInt(selectedVersion, 10) : 1
      );
      responseLogger.info(`Loaded form template successfully version ${selectedVersion || 1}`);
    } catch (error) {
      responseLogger.error("Error loading form template: ", error);
      toast.error(<TemplateFailed />, "wide");
      return;
    }

    // Import decryption key once

    await processResponsesToZip({
      incrementProcessedSubmissionsCount,
      setHasMaliciousAttachments,
      apiClient,
      localVault,
      formResponseIds,
      selectedFormat,
      formId: String(formId),
      formTemplate: formTemplate!,
      versionNumber: selectedVersion ? parseInt(selectedVersion) : 1,
      logger: responseLogger,
      interruptRef,
    });

    // Get subsequent submissions (always fetch full set, then filter)
    // eslint-disable-next-line no-await-in-loop
    // formResponses = await retrieveResponses();
    // if (activeSelectedVersion) {
    //   formResponses = formResponses.filter((s) => String(s.version) === activeSelectedVersion);
    // }
    // }

    // Timer end
    const endTime = Date.now();

    const durationMs = endTime - startTime;
    const durationStr = formatDuration(durationMs);

    // Determine completion status
    sessionCompleted = !interruptRef.current;

    if (sessionCompleted) {
      responseLogger.info(`Processing session completed in ${durationStr}.`);
    } else {
      responseLogger.warn(`Processing session interrupted after ${durationStr}.`);
    }

    responseLogger.info(`Processed ${processedSubmissionsCountRef.current} submissions.`);

    // Cleanup
    interruptRef.current = false;
    setNewFormSubmissions(null);
    setCurrentSubmissionId(null);
    setProcessingCompleted(true);
  }, [
    apiClient,
    incrementProcessedSubmissionsCount,
    privateApiKey,
    selectedFormat,
    setInterrupt,
    formId,
    localVault,
    selectedVersion,
  ]);

  const resetState = useCallback(() => {
    setPrivateApiKey(null);
    setApiClient(null);

    setNewFormSubmissions(null);
    resetProcessingCompleted();
    resetProcessedSubmissionsCount();
    setHasMaliciousAttachments(false);
    setSelectedFormat("csv");
    setSelectedVersion(null);
    setHasError(false);
    setInterrupt(false);
    interruptRef.current = false;
  }, [resetProcessedSubmissionsCount, resetProcessingCompleted, setInterrupt]);

  const contextValue = useMemo(
    () => ({
      locale,
      formId,
      isCompatible,
      privateApiKey,
      setPrivateApiKey,
      apiClient,
      setApiClient,
      checkForNewResponses,
      newFormSubmissions,
      processedSubmissionsCount,
      incrementProcessedSubmissionsCount,
      resetProcessedSubmissionsCount,
      setProcessedSubmissionsCount,
      processResponses,
      retrieveResponses,
      processingCompleted,
      resetProcessingCompleted,
      hasError,
      setHasError,
      selectedFormat,
      setSelectedFormat,
      selectedVersion,
      setSelectedVersion,
      interrupt: isProcessingInterrupted,
      setInterrupt,
      currentSubmissionId,
      hasMaliciousAttachments,
      setHasMaliciousAttachments,
      setCurrentSubmissionId,
      resetState,
      localVault,
      logger: responseLogger,
    }),
    [
      locale,
      formId,
      isCompatible,
      privateApiKey,
      apiClient,
      retrieveResponses,
      newFormSubmissions,
      processedSubmissionsCount,
      incrementProcessedSubmissionsCount,
      resetProcessedSubmissionsCount,
      setProcessedSubmissionsCount,
      processResponses,
      processingCompleted,
      resetProcessingCompleted,
      hasError,
      selectedFormat,
      setSelectedFormat,
      isProcessingInterrupted,
      setInterrupt,
      currentSubmissionId,
      hasMaliciousAttachments,
      selectedVersion,
      setSelectedVersion,
      setCurrentSubmissionId,
      resetState,
      checkForNewResponses,
      localVault,
    ]
  );

  return <ResponsesContext.Provider value={contextValue}>{children}</ResponsesContext.Provider>;
};

export const useResponsesContext = () => {
  const context = useContext(ResponsesContext);
  if (context === undefined) {
    throw new Error("useResponses must be used within a ResponsesContextProvider");
  }
  return context;
};
