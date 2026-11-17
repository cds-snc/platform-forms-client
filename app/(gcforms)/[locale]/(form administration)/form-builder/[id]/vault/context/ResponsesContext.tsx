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
import { processBlockOfResponses } from "../lib/processResponse";
import { importPrivateKeyDecrypt } from "../lib/utils";
import { formatDuration } from "../lib/formatDuration";
import { EncryptedVault } from "../lib/localVault";
import { fetchNewSubmissions, newResponsesExist } from "../actions";
import { StartFromExclusiveResponse, VaultSubmissionOverview } from "@lib/types";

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
  retrieveResponses: () => Promise<NewFormSubmission[]>;
  checkForNewResponses: () => Promise<Boolean>;
  newFormSubmissions: NewFormSubmission[] | null;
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
  activeSelectedVersion: string | null;
  interrupt: boolean;
  setInterrupt: Dispatch<SetStateAction<boolean>>;
  currentSubmissionId: string | null;
  hasMaliciousAttachments: boolean;
  setHasMaliciousAttachments: Dispatch<SetStateAction<boolean>>;
  setCurrentSubmissionId: Dispatch<SetStateAction<string | null>>;
  resetState: () => void;
  resetNewSubmissions: () => void;
  logger: ResponseDownloadLogger;
  responseVersions: string[];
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

  const [lastProcessedKey, setLastProcessedKey] = useState<null | StartFromExclusiveResponse>(null);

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
  }, [formId]);

  const retrieveResponses = useCallback(async () => {
    if (!apiClient) {
      return [];
    }

    responseLogger.info("Retrieving new form submissions");

    try {
      const response = await fetchNewSubmissions({ formId, lastKey: lastProcessedKey });
      if ("error" in response) {
        throw new Error(response.error);
      }
      const { submissions, startFromExclusiveResponse } = response;
      if (startFromExclusiveResponse) {
        setLastProcessedKey(startFromExclusiveResponse);
      } else {
        setLastProcessedKey(null);
      }
      setNewFormSubmissions(submissions);

      responseLogger.info(`Queued ${submissions.length} new form submissions for processing`);

      return submissions;
    } catch (error) {
      responseLogger.error("Error loading submissions:", error);
      setNewFormSubmissions([]);
      toast.error(<ErrorRetreivingSubmissions />, "wide");
      return [];
    }
  }, [apiClient]);

  const resetNewSubmissions = useCallback(() => {
    setNewFormSubmissions([]);
  }, []);

  const responseVersions = useMemo(() => {
    if (!newFormSubmissions || newFormSubmissions.length === 0) {
      return [];
    }

    const versionsSet = new Set<string>();
    newFormSubmissions.forEach((submission) => {
      if (submission.version) {
        versionsSet.add(String(submission.version));
      }
    });

    return Array.from(versionsSet).sort();
  }, [newFormSubmissions]);

  // Derive the effective/active selected version without synchronously
  // mutating state inside an effect. If exactly one version exists, treat
  // that as the active selection; otherwise use the user-selected value.
  const activeSelectedVersion = useMemo(() => {
    if (!responseVersions || responseVersions.length === 0) return null;
    if (responseVersions.length === 1) return responseVersions[0];
    if (selectedVersion && responseVersions.includes(selectedVersion)) return selectedVersion;
    return null;
  }, [responseVersions, selectedVersion]);

  const resetProcessingCompleted = useCallback(() => {
    setProcessingCompleted(false);
  }, []);

  const processResponses = useCallback(
    async (initialSubmissions?: NewFormSubmission[]) => {
      responseLogger.info("Beginning processing of form responses");

      // Timer start
      const startTime = Date.now();
      let sessionCompleted = false;

      // Reset interrupt state
      setInterrupt(false);
      setHasError(false);

      let formTemplate;
      // let csvFileHandle: FileSystemFileHandle | null = null;
      // let htmlDirectoryHandle: FileSystemDirectoryHandle | null = null;
      let formResponses = [...(initialSubmissions || newFormSubmissions || [])];

      responseLogger.info(
        `Processing ${formResponses.length} submissions for form ID ${formId} and version ${
          activeSelectedVersion || 1
        }`
      );

      // If a specific version is selected (or implied), only process submissions for that version
      if (activeSelectedVersion) {
        formResponses = formResponses.filter((s) => String(s.version) === activeSelectedVersion);
      }

      responseLogger.info(
        `After filtering by version, ${formResponses.length} submissions remain for processing`
      );

      if (!privateApiKey || !apiClient) {
        responseLogger.error("Missing required context values, aborting processing");
        return;
      }

      // try {
      //   formTemplate = await apiClient.getFormTemplate(
      //     activeSelectedVersion ? parseInt(activeSelectedVersion, 10) : 1
      //   );
      //   responseLogger.info(
      //     `Loaded form template successfully version ${activeSelectedVersion || 1}`
      //   );
      //   formId = apiClient.getFormId();
      // } catch (error) {
      //   responseLogger.error("Error loading form template: ", error);
      //   toast.error(<TemplateFailed />, "wide");
      //   return;
      // }

      /**
       * Initialize CSV if needed
       */
      // if (selectedFormat === "csv") {
      //   const result = await initCsv({ formId, dirHandle: directoryHandle, formTemplate });
      //   responseLogger.info("Initialized CSV file: ", result.handle?.name);

      //   csvFileHandle = result && result.handle;
      //   const csvExists = result && !result.created;

      //   if (csvExists) {
      //     // Use defeault toast --- which will auto dismiss
      //     toast.success(<CsvDetected />);
      //   }
      // }

      /**
       * Prepare HTML directory if needed
       */
      // if (selectedFormat === "html") {
      //   htmlDirectoryHandle = await directoryHandle.getDirectoryHandle(HTML_DOWNLOAD_FOLDER, {
      //     create: true,
      //   });
      //   responseLogger.info("Initialized HTML directory: ", htmlDirectoryHandle.name);
      // }

      responseLogger.info(`Processing next ${formResponses.length} submissions`);
      // Import decryption key once
      const decryptionKey = await importPrivateKeyDecrypt(privateApiKey.key);
      const localVault = await EncryptedVault.init(decryptionKey, formId);

      //  while (formResponses.length > 0 && !interruptRef.current) {
      // eslint-disable-next-line no-await-in-loop
      await processBlockOfResponses({
        incrementProcessedSubmissionsCount,
        setHasMaliciousAttachments,
        apiClient,
        localVault,
        formSubmissions: formResponses,
        selectedFormat,
        formId: String(formId),
        formTemplate: formTemplate!,
        versionNumber: activeSelectedVersion ? parseInt(activeSelectedVersion, 10) : 1,
        t,
        logger: responseLogger,
      });

      // if (interruptRef.current) {
      //   break;
      // }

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
    },
    [
      apiClient,
      incrementProcessedSubmissionsCount,
      newFormSubmissions,
      privateApiKey,
      retrieveResponses,
      selectedFormat,
      activeSelectedVersion,
      setInterrupt,
      t,
      formId,
    ]
  );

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
      retrieveResponses,
      checkForNewResponses,
      newFormSubmissions,
      processedSubmissionsCount,
      incrementProcessedSubmissionsCount,
      resetProcessedSubmissionsCount,
      setProcessedSubmissionsCount,
      processResponses,
      processingCompleted,
      resetProcessingCompleted,
      hasError,
      setHasError,
      selectedFormat,
      setSelectedFormat,
      selectedVersion,
      setSelectedVersion,
      activeSelectedVersion,
      interrupt: isProcessingInterrupted,
      setInterrupt,
      currentSubmissionId,
      hasMaliciousAttachments,
      setHasMaliciousAttachments,
      setCurrentSubmissionId,
      resetState,
      resetNewSubmissions,
      logger: responseLogger,
      responseVersions,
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
      activeSelectedVersion,
      setCurrentSubmissionId,
      resetState,
      resetNewSubmissions,
      responseVersions,
      checkForNewResponses,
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
