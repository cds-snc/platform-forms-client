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

import { PrivateApiKey } from "../lib/types";
import { GCFormsApiClient } from "../lib/apiClient";
import { toast } from "../../../components/shared/Toast";

import { ErrorRetreivingSubmissions } from "../components/Toasts";

import { ATTACHMENTS_FOLDER } from "../lib/constants";

import { ResponseDownloadLogger } from "../lib/logger";
import { commonProcessing, retrieveNewResponse, streamDownloadViaSW } from "../lib/processResponse";
import { importPrivateKeyDecrypt } from "../lib/utils";

import { fetchNewSubmissions, newResponsesExist } from "../actions";
import { chunkArray } from "@lib/utils";
import { ZipWriter } from "@zip.js/zip.js/lib/zip-core-writer.js";

// Singleton logger instance
const responseLogger = new ResponseDownloadLogger();

interface ResponsesContextType {
  locale: string;
  formId: string;
  isCompatible: boolean;
  setPrivateApiKey: Dispatch<SetStateAction<PrivateApiKey | null>>;
  apiClient: GCFormsApiClient | null;
  setApiClient: Dispatch<SetStateAction<GCFormsApiClient | null>>;

  checkForNewResponses: () => Promise<boolean>;
  processedSubmissionsCount: number;
  resetProcessedSubmissionsCount: () => void;

  processingCompleted: boolean;
  resetProcessingCompleted: () => void;
  selectedFormat: string;
  setSelectedFormat: Dispatch<SetStateAction<string>>;
  setInterrupt: (value: boolean) => void;
  hasMaliciousAttachments: boolean;
  resetState: () => void;
  logger: ResponseDownloadLogger;
  setProcessedSubmissionsCount: (val: number) => void;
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
  const [processingCompleted, setProcessingCompleted] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string>("");
  const [hasMaliciousAttachments, setHasMaliciousAttachments] = useState<boolean>(false);
  const [processedSubmissionsCount, setProcessedSubmissionsCountState] = useState<number>(0);

  const interruptRef = useRef<boolean>(false);

  const setInterrupt = useCallback((value: boolean) => {
    interruptRef.current = value;
  }, []);

  const incrementProcessedSubmissionsCount = useCallback(() => {
    setProcessedSubmissionsCountState((prev) => prev + 1);
  }, []);

  const setProcessedSubmissionsCount = useCallback((val: number) => {
    setProcessedSubmissionsCountState(val);
  }, []);

  const resetProcessedSubmissionsCount = useCallback(() => {
    setProcessedSubmissionsCountState(0);
  }, []);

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
    const handleBeforeUnload = () => {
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
    if (!apiClient || !privateApiKey) {
      throw new Error("Could not retrieve responses, missing requirement");
    }
    const decryptionKey = await importPrivateKeyDecrypt(privateApiKey.key);
    const versionNumber = 1;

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
    const zipWriter = new ZipWriter(zipFileStream.writable, {
      zip64: true,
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
                decryptionKey,
                responseName: submission.name,
                logger: responseLogger,
              }).then(async (response) => {
                return commonProcessing({
                  setHasMaliciousAttachments,
                  zipWriter,
                  submission: response,
                  formId,
                  formTemplate,
                  versionNumber,
                  selectedFormat,
                }).then(() => incrementProcessedSubmissionsCount());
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
  }, [
    apiClient,
    formId,
    setInterrupt,
    privateApiKey,
    selectedFormat,
    incrementProcessedSubmissionsCount,
  ]);

  const resetProcessingCompleted = useCallback(() => {
    setProcessingCompleted(false);
  }, []);

  const resetState = useCallback(() => {
    setPrivateApiKey(null);
    setApiClient(null);

    resetProcessingCompleted();
    resetProcessedSubmissionsCount();
    setHasMaliciousAttachments(false);
    setSelectedFormat("csv");
    setInterrupt(false);
  }, [resetProcessedSubmissionsCount, resetProcessingCompleted, setInterrupt]);

  const contextValue = useMemo(
    () => ({
      locale,
      formId,
      isCompatible,
      setPrivateApiKey,
      apiClient,
      setApiClient,
      checkForNewResponses,
      processedSubmissionsCount,
      resetProcessedSubmissionsCount,
      setProcessedSubmissionsCount,
      processingCompleted,
      resetProcessingCompleted,
      selectedFormat,
      setSelectedFormat,
      setInterrupt,
      hasMaliciousAttachments,
      resetState,

      logger: responseLogger,
      downloadAndProcessResponses,
    }),
    [
      locale,
      formId,
      isCompatible,
      apiClient,
      setProcessedSubmissionsCount,
      processedSubmissionsCount,
      resetProcessedSubmissionsCount,

      processingCompleted,
      resetProcessingCompleted,
      selectedFormat,
      setSelectedFormat,
      setInterrupt,
      hasMaliciousAttachments,
      resetState,
      checkForNewResponses,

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
