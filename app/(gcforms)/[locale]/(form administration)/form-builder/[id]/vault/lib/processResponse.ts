import { CompleteAttachment, FormSubmission } from "./types";
import { decryptFormSubmission } from "./utils";
import {
  ATTACHMENTS_FOLDER,
  MALICIOUS_ATTACHMENTS_FOLDER,
  MAPPING_FILENAME,
  RAW_RESPONSE_FOLDER,
  SOURCE_FOLDER,
  HTML_DOWNLOAD_FOLDER,
} from "./constants";
import { FormProperties } from "@root/lib/types";
import { GCFormsApiClient } from "./apiClient";
import { writeHtml } from "./htmlWriter";

import { ResponseDownloadLogger } from "./logger";

// Avoid the SWC async-generator transform bug in zip.js's reader entry.
import type { ZipWriter } from "@zip.js/zip.js/lib/zip-core-writer.js";
import { withRetry } from "@root/lib/utils/retry";
import { logMessage } from "@lib/logger";

export const commonProcessing = async ({
  setHasMaliciousAttachments,
  zipWriter,
  submission,
  selectedFormat,
  formId,
  apiClient,
}: {
  setHasMaliciousAttachments: React.Dispatch<React.SetStateAction<boolean>>;
  zipWriter: ZipWriter<unknown>;
  submission: Awaited<ReturnType<typeof retrieveNewResponse>>;
  formId: string;
  selectedFormat: string;
  apiClient: GCFormsApiClient;
}) => {
  // Download Files and transform response to saving
  // check if there are files to download
  const fileNameMapping: ResponseFilenameMapping = new Map();
  if (submission.attachments && submission.attachments.length > 0) {
    const downloadResults: AttachmentDownloadResult[] = [];
    await zipWriter.add(`${ATTACHMENTS_FOLDER}/${submission.submissionId}`, undefined, {
      directory: true,
    });

    const responseAttachmentsWithRenameTo = deduplicateAttachmentFilenames(submission.attachments);

    // async download all attachments to local cache
    await Promise.all(
      responseAttachmentsWithRenameTo.map(async (attachment) => {
        if (attachment.isPotentiallyMalicious) setHasMaliciousAttachments(true);
        return downloadAttachmentAndStreamToZip(
          submission.submissionId,
          attachment,
          zipWriter
        ).then((data) => downloadResults.push(data));
      })
    );

    // Build mapping of attachment ID to filenames
    downloadResults.forEach(({ id, originalName, actualName, isPotentiallyMalicious, md5 }) => {
      fileNameMapping.set(id, { originalName, actualName, isPotentiallyMalicious, md5 });
    });

    // write mapping file to zip

    // create mapping file
    const mappingFileStream = new Blob([
      JSON.stringify(Object.fromEntries(fileNameMapping), null, 2),
    ]).stream();

    await zipWriter.add(
      `${ATTACHMENTS_FOLDER}/${submission.submissionId}/${MAPPING_FILENAME}`,
      mappingFileStream
    );
  }
  await zipWriter.add(
    `${SOURCE_FOLDER}/${RAW_RESPONSE_FOLDER}/${submission.submissionId}.json`,
    new Blob([
      JSON.stringify(
        { ...submission, attachments: fileNameMapping },
        (_, value) => {
          if (value instanceof Map) {
            return [...value];
          }
          return value;
        },
        2
      ),
    ]).stream()
  );

  // get template version from api client cache
  const formTemplate = await apiClient.getFormTemplate(submission.version);

  switch (selectedFormat) {
    case "html": {
      return processHTMLResponseToZip({
        zipWriter,
        submission,
        formId,
        formTemplate,
        versionNumber: submission.version,
        fileNameMapping,
      });
    }

    case "csv": {
      return processCSVResponseToZip();
    }
  }
};

const processCSVResponseToZip = async () => {
  // TODO - Implement stream for CSV Response type
};

const processHTMLResponseToZip = async ({
  zipWriter,
  submission,
  formId,
  formTemplate,
  versionNumber,
  fileNameMapping,
}: {
  zipWriter: ZipWriter<unknown>;
  submission: Awaited<ReturnType<typeof retrieveNewResponse>>;
  formId: string;
  formTemplate: FormProperties;
  versionNumber?: number | null;
  fileNameMapping: ResponseFilenameMapping;
}) => {
  const htmlReadableStream = await writeHtml({
    formTemplate,
    submission: {
      submissionId: submission.submissionId,
      createdAt: submission.createdAt,
      rawAnswers: submission.rawAnswers,
    },
    formId,
    versionNumber,
    attachments: fileNameMapping,
  });

  await zipWriter.add(
    `${HTML_DOWNLOAD_FOLDER}/${submission.submissionId}.html`,
    htmlReadableStream
  );
};

export type ResponseFilenameMapping = Map<
  string,
  { originalName: string; actualName: string; isPotentiallyMalicious: boolean; md5: string }
>;

export type AttachmentDownloadResult = {
  id: string;
  originalName: string;
  actualName: string;
  isPotentiallyMalicious: boolean;
  md5: string;
};

export const retrieveNewResponse = async ({
  apiClient,
  decryptionKey,
  responseName,
  logger,
}: {
  apiClient: GCFormsApiClient;
  responseName: string;
  logger: ResponseDownloadLogger;
  decryptionKey: CryptoKey;
}) => {
  // Retrieve encrypted response from API
  const encryptedSubmission = await withRetry(() => apiClient.getFormSubmission(responseName), {
    maxRetries: 6,
    onRetry: (attempt, error) => {
      const cause = error instanceof Error && error.cause ? error.cause : null;
      logger.warn(`Attempt ${attempt} to download submission ${responseName} failed: ${error}`, {
        cause,
      });
    },
    onFinalFailure: async (error, totalAttempts) => {
      const cause = error instanceof Error && error.cause ? error.cause : null;
      logger.error(
        `Failed to download submission ${responseName} after ${totalAttempts} attempts: ${error}`,
        { cause }
      );
    },
    isRetryable: (error) => {
      const err = error as { response?: { status?: number } };
      // Retry on network errors or 5xx server errors, but not on 4xx client errors
      return !err.response || (err.response.status !== undefined && err.response.status >= 500);
    },
  });

  // Decrypt response data
  const decryptedData = await decryptFormSubmission(encryptedSubmission, decryptionKey);
  const decryptedResponse: FormSubmission = JSON.parse(decryptedData);

  return {
    submissionId: responseName,
    confirmationCode: decryptedResponse.confirmationCode,
    checksum: decryptedResponse.checksum,
    createdAt: new Date(decryptedResponse.createdAt).toISOString(),
    rawAnswers: JSON.parse(decryptedResponse.answers),
    attachments: decryptedResponse.attachments,
    version: decryptedResponse.version ?? 1,
  };
};

export const deduplicateAttachmentFilenames = (attachments: CompleteAttachment[]) => {
  const nameCount: Record<string, number> = {};
  return attachments.map((attachment) => {
    const lastDot = attachment.name.lastIndexOf(".");
    const base = lastDot !== -1 ? attachment.name.substring(0, lastDot) : attachment.name;
    const ext = lastDot !== -1 ? attachment.name.substring(lastDot) : "";
    const key = attachment.name;
    const count = nameCount[key] || 0;
    nameCount[key] = count + 1;
    let renameTo = attachment.name;
    if (count > 0) {
      renameTo = `${base} (${count})${ext}`;
    }
    return { ...attachment, renameTo };
  });
};

const downloadAttachmentAndStreamToZip = async (
  submissionName: string,
  attachment: CompleteAttachment,
  zipWriter: ZipWriter<unknown>
): Promise<AttachmentDownloadResult> => {
  const fileName = attachment.renameTo ?? attachment.name;
  const response = await fetch(attachment.downloadLink);

  // Ensure the fetch was successful
  if (!response.ok) {
    logMessage.error(
      `DownloadAttachment HTTP Error status: ${response.status} ${response.statusText}`
    );
    throw new Error(
      `DownloadAttachment HTTP Error status: ${response.status} ${response.statusText}`
    );
  }

  if (!response.body) {
    logMessage.error(`Body for ${submissionName} on attachment ${fileName} failed`);
  }

  if (attachment.isPotentiallyMalicious) {
    await zipWriter.add(
      `${ATTACHMENTS_FOLDER}/${MALICIOUS_ATTACHMENTS_FOLDER}/${submissionName}/${fileName}`,
      response.body
    );
  } else {
    await zipWriter.add(`${ATTACHMENTS_FOLDER}/${submissionName}/${fileName}`, response.body);
  }

  return {
    id: attachment.id,
    originalName: attachment.name,
    actualName: attachment.renameTo ?? attachment.name,
    isPotentiallyMalicious: attachment.isPotentiallyMalicious,
    md5: attachment.md5,
  };
};
export async function streamDownloadViaSW(
  readableStream: ReadableStream<Uint8Array>,
  filename: string
): Promise<void> {
  const registration = await navigator.serviceWorker.ready;

  // Transfer the ReadableStream to the Service Worker
  registration.active?.postMessage({ stream: readableStream, filename }, [readableStream]);

  const iframe = document.createElement("iframe");
  iframe.style.display = "none";
  iframe.src = `/stream-download/${encodeURIComponent(filename)}`;
  document.body.appendChild(iframe);
}
