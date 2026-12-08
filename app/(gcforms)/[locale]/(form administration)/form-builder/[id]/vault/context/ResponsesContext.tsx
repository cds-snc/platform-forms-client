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

import {
  ErrorRetreivingSubmissions,
  TemplateFailed,
  FileWriteError,
  InvalidStateError as InvalidStateErrorToast,
  QuotaExceededError as QuotaExceededErrorToast,
  NotAllowedError as NotAllowedErrorToast,
} from "../components/Toasts";

import {
  ATTACHMENTS_FOLDER,
  MALICIOUS_ATTACHMENTS_FOLDER,
  MAPPING_FILENAME,
  RAW_RESPONSE_FOLDER,
  SOURCE_FOLDER,
  HTML_DOWNLOAD_FOLDER,
} from "../lib/constants";

import { ResponseDownloadLogger } from "../lib/logger";
import {
  processHTMLResponseToZip,
  retrieveNewResponse,
  streamDownloadViaSW,
} from "../lib/processResponse";
import { importPrivateKeyDecrypt } from "../lib/utils";
import { formatDuration } from "../lib/formatDuration";
import { EncryptedVault } from "../lib/localVault";
import { fetchNewSubmissions, newResponsesExist } from "../actions";
import { VaultSubmissionOverview } from "@lib/types";
import { chunkArray } from "@lib/utils";
import { ZipWriter } from "@zip.js/zip.js/lib/zip-core-writer.js";
import { logMessage } from "@lib/logger";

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

  checkForNewResponses: () => Promise<boolean>;
  processedSubmissionsCount: number;
  incrementProcessedSubmissionsCount: () => void;
  resetProcessedSubmissionsCount: () => void;
  setProcessedSubmissionsCount: (count: number) => void;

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
  downloadAndProcessResponses: () => Promise<void>;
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
    setProcessedSubmissionsCountState((prev) => count + prev);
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

  const downloadAndProcessResponses = useCallback(async () => {
    if (!apiClient || !privateApiKey || !localVault) {
      throw new Error("Could not retrieve responses, missing requirement");
    }

    const versionNumber = selectedVersion ? parseInt(selectedVersion) : 1;

    // reset state

    setInterrupt(false);
    setProcessingCompleted(false);

    // Create the zip file stream and attach it to

    const zipFileStream = new TransformStream();

    // initiate service worker download

    const downloadPromise = streamDownloadViaSW(
      zipFileStream.readable,
      `${formId}-${versionNumber}-${selectedFormat}.zip`
    );
    const controller = new AbortController();

    const zipWriter = new ZipWriter(zipFileStream.writable, {
      zip64: true,
      signal: controller.signal,
      useWebWorkers: false,
    });

    await zipWriter.add(ATTACHMENTS_FOLDER, undefined, { directory: true });

    responseLogger.info("Retrieving new form submissions");
    let lastProcessedKey = undefined;

    try {
      const formTemplate = await apiClient.getFormTemplate(versionNumber);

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
          if (interruptRef.current) break;
          // eslint-disable-next-line no-await-in-loop
          await Promise.all(
            chunk.map((submission) =>
              retrieveNewResponse({
                apiClient,
                localVault,
                responseName: submission.name,
                logger: responseLogger,
              }).then((response) => {
                switch (selectedFormat) {
                  case "html":
                    return processHTMLResponseToZip({
                      setHasMaliciousAttachments,
                      zipWriter,
                      submission: response,
                      formId,
                      formTemplate,
                      versionNumber,
                    }).then(() => incrementProcessedSubmissionsCount());

                  default:
                    logMessage.error(`Invalid format selected: ${selectedFormat}`);
                }
              })
            )
          );
        }
      }
    } catch (error) {
      responseLogger.error("Error loading submissions:", error);
      toast.error(<ErrorRetreivingSubmissions />, "wide");
    } finally {
      await zipWriter.close();
      await downloadPromise;
      setProcessingCompleted(true);
    }
  }, [apiClient, formId, localVault, setInterrupt, privateApiKey, selectedFormat, selectedVersion]);

  const resetProcessingCompleted = useCallback(() => {
    setProcessingCompleted(false);
  }, []);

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
      downloadAndProcessResponses,
    }),
    [
      locale,
      formId,
      isCompatible,
      privateApiKey,
      apiClient,

      newFormSubmissions,
      processedSubmissionsCount,
      incrementProcessedSubmissionsCount,
      resetProcessedSubmissionsCount,
      setProcessedSubmissionsCount,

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
      downloadAndProcessResponses,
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
