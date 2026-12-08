import type { FileSystemDirectoryHandle } from "native-file-system-adapter";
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
import { writeRow } from "./csvWriter";
import { md5 } from "hash-wasm";
import { withRetry } from "@root/lib/utils/retry";
import { ResponseDownloadLogger } from "./logger";
import { EncryptedVault, LOCAL_CACHE_NAME } from "./localVault";
// Avoid the SWC async-generator transform bug in zip.js's reader entry.
import type { ZipWriter } from "@zip.js/zip.js/lib/zip-core-writer.js";
import { ResponseDownloadErrorCode } from "@lib/responseDownloadFormats/types";
import { logMessage } from "@lib/logger";

export const processHTMLResponseToZip = async ({
  setHasMaliciousAttachments,
  zipWriter,
  submission,
  formId,
  formTemplate,
  versionNumber,
}: {
  setHasMaliciousAttachments: React.Dispatch<React.SetStateAction<boolean>>;
  zipWriter: ZipWriter<unknown>;
  submission: Awaited<ReturnType<typeof retrieveNewResponse>>;
  formId: string;
  formTemplate: FormProperties;
  versionNumber?: number | null;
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

  //create stream for html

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
  return zipWriter.add(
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
};
/*
export const processResponsesToZip = async ({
  incrementProcessedSubmissionsCount,
  setHasMaliciousAttachments,
  apiClient,
  localVault,
  formResponseIds,
  selectedFormat,
  formId,
  formTemplate,
  versionNumber,
  logger,
  interruptRef,
}: {
  incrementProcessedSubmissionsCount: (val?: number) => void;
  setHasMaliciousAttachments: React.Dispatch<React.SetStateAction<boolean>>;
  apiClient: GCFormsApiClient;
  localVault: EncryptedVault;
  formResponseIds: IDBValidKey[];
  selectedFormat: string;
  formId: string;
  formTemplate: FormProperties;
  versionNumber?: number | null;
  logger: ResponseDownloadLogger;
  interruptRef: RefObject<boolean>;
}) => {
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
  });

  zipWriter.add(ATTACHMENTS_FOLDER, undefined, { directory: true });

  for (const chunk of chunkArray(formResponseIds, 20)) {
    if (interruptRef.current) {
      controller.abort();
      // eslint-disable-next-line no-await-in-loop
      await zipFileStream.readable.cancel();
      break;
    }
    // eslint-disable-next-line no-await-in-loop
    const currentCycle = await localVault.getRecords(chunk);
    const chunkPromises = currentCycle.entries().map(async ([name, record]) => {
      // Short circuit if the record is undefined (does not exist in the local vault)
      if (typeof record === "undefined") {
        throw new Error(`Submission ${name} no longer exists in local vault`);
      }

      // write files to zip
      if (record.attachments.size > 0) {
        zipWriter.add(`${ATTACHMENTS_FOLDER}/${name}`, undefined, { directory: true });

        // create mapping file
        const mappingFileStream = new Blob([
          JSON.stringify(Object.fromEntries(record.attachments), null, 2),
        ]).stream();

        zipWriter.add(`${ATTACHMENTS_FOLDER}/${name}/${MAPPING_FILENAME}`, mappingFileStream);

        const fileEntries = await localVault.getFiles(Array.from(record.attachments.keys()));

        const filePromises = fileEntries.values().map((attachment) => {
          if (typeof attachment === "undefined") {
            throw new Error(`File on response ${name} no longer exists in local vault`);
          }

          if (attachment.isPotentiallyMalicious) {
            setHasMaliciousAttachments(true);
            return zipWriter.add(
              `${ATTACHMENTS_FOLDER}/${MALICIOUS_ATTACHMENTS_FOLDER}/${name}/${attachment.actualName}`,
              attachment.fileContents.stream()
            );
          }

          return zipWriter.add(
            `${ATTACHMENTS_FOLDER}/${name}/${attachment.actualName}`,
            attachment.fileContents.stream()
          );
        });

        await Promise.all(filePromises);
      }

      //create stream for html

      const htmlReadableStream = await writeHtml({
        formTemplate,
        submission: record,
        formId,
        versionNumber,
        attachments: record.attachments,
      });
      incrementProcessedSubmissionsCount();
      zipWriter.add(`${HTML_DOWNLOAD_FOLDER}/${name}.html`, htmlReadableStream);
      return zipWriter.add(
        `${SOURCE_FOLDER}/${RAW_RESPONSE_FOLDER}/${name}.json`,
        new Blob([
          JSON.stringify(
            record,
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
    });

    // eslint-disable-next-line no-await-in-loop
    await Promise.all(chunkPromises);
    logger.info("Completed First batch of responses");
  }

  // Process records into format and zip file.
  // use zip.js and service worker to steam contents to anchor link

  await zipWriter.close();
  await downloadPromise;

  // if (confirmedResponse.attachments && confirmedResponse.attachments.size > 0) {
  //   if (
  //     Array.from(confirmedResponse.attachments.values()).some((att) => att.isPotentiallyMalicious)
  //   ) {
  //     setHasMaliciousAttachments(true);
  //   }

  //   const attachmentsDirectory = await workingDirectoryHandle.getDirectoryHandle(
  //     ATTACHMENTS_FOLDER,
  //     { create: true }
  //   );
  //   const responseAttachmentsDirectory = await attachmentsDirectory.getDirectoryHandle(
  //     responseName,
  //     { create: true }
  //   );

  //   // Write a mapping file for attachments
  //   const mappingFileHandle = await responseAttachmentsDirectory.getFileHandle(MAPPING_FILENAME, {
  //     create: true,
  //   });
  //   const mappingFileStream = await mappingFileHandle.createWritable({ keepExistingData: false });
  //   await mappingFileStream.write(
  //     JSON.stringify(Object.fromEntries(confirmedResponse.attachments), null, 2)
  //   );
  //   await mappingFileStream.close();
  //}

  // switch (selectedFormat) {
  //   case "html":
  //     if (!htmlDirectoryHandle) {
  //       throw new Error("HTML directory handle is null");
  //     }

  //     await writeHtml({
  //       htmlDirectoryHandle,
  //       formTemplate,
  //       submission: confirmedResponse,
  //       attachments: confirmedResponse.attachments,
  //       formId,
  //       versionNumber,
  //       t,
  //     });
  //     break;
  //   default:
  //     if (!csvFileHandle) {
  //       throw new Error("CSV file handle is null");
  //     }

  //     await writeRow({
  //       submissionId: confirmedResponse.submissionId,
  //       createdAt: confirmedResponse.createdAt,
  //       formTemplate,
  //       csvFileHandle,
  //       rawAnswers: confirmedResponse.rawAnswers,
  //       attachments: confirmedResponse.attachments,
  //     });
  //     break;
  // }
};
*/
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
  localVault,
  responseName,
  logger,
}: {
  apiClient: GCFormsApiClient;
  localVault: EncryptedVault;
  responseName: string;
  logger: ResponseDownloadLogger;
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
  const decryptedData = await decryptFormSubmission(encryptedSubmission, localVault.encryptionKey);
  const decryptedResponse: FormSubmission = JSON.parse(decryptedData);

  return {
    submissionId: responseName,
    confirmationCode: decryptedResponse.confirmationCode,
    checksum: decryptedResponse.checksum,
    createdAt: new Date(decryptedResponse.createdAt).toISOString(),
    rawAnswers: JSON.parse(decryptedResponse.answers),
    attachments: decryptedResponse.attachments,
  };
};

export const downloadResponse = async ({
  apiClient,
  localVault,
  responseName,
  logger,
}: {
  apiClient: GCFormsApiClient;
  localVault: EncryptedVault;
  responseName: string;
  logger: ResponseDownloadLogger;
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
  const decryptedData = await decryptFormSubmission(encryptedSubmission, localVault.encryptionKey);
  const decryptedResponse: FormSubmission = JSON.parse(decryptedData);

  const fileNameMapping: ResponseFilenameMapping = new Map();

  // check if there are files to download
  if (decryptedResponse.attachments && decryptedResponse.attachments.length > 0) {
    const downloadResults: AttachmentDownloadResult[] = [];

    const responseAttachmentsWithRenameTo = deduplicateAttachmentFilenames(
      decryptedResponse.attachments
    );

    // async download all attachments
    await Promise.all(
      responseAttachmentsWithRenameTo.map(async (attachment) => {
        const res = await downloadAttachment(attachment);
        downloadResults.push(res);
      })
    );

    // Build mapping of attachment ID to filenames
    downloadResults.forEach(({ id, originalName, actualName, isPotentiallyMalicious, md5 }) => {
      fileNameMapping.set(id, { originalName, actualName, isPotentiallyMalicious, md5 });
    });
  }

  logger.info(`Downloaded response ${responseName}`);

  return {
    submissionId: responseName,
    confirmationCode: decryptedResponse.confirmationCode,
    checksum: decryptedResponse.checksum,
    createdAt: new Date(decryptedResponse.createdAt).toISOString(),
    rawAnswers: JSON.parse(decryptedResponse.answers),
    attachments: fileNameMapping,
  };
};

// const downloadAndConfirmResponse = async ({
//   apiClient,
//   localVault,
//   responseName,
//   logger,
// }: {
//   apiClient: GCFormsApiClient;
//   localVault: EncryptedVault;
//   responseName: string;
//   logger: ResponseDownloadLogger;
// }) => {
//   // Retrieve encrypted response from API
//   const encryptedSubmission = await withRetry(() => apiClient.getFormSubmission(responseName), {
//     maxRetries: 6,
//     onRetry: (attempt, error) => {
//       const cause = error instanceof Error && error.cause ? error.cause : null;
//       logger.warn(`Attempt ${attempt} to download submission ${responseName} failed: ${error}`, {
//         cause,
//       });
//     },
//     onFinalFailure: async (error, totalAttempts) => {
//       const cause = error instanceof Error && error.cause ? error.cause : null;
//       logger.error(
//         `Failed to download submission ${responseName} after ${totalAttempts} attempts: ${error}`,
//         { cause }
//       );
//     },
//     isRetryable: (error) => {
//       const err = error as { response?: { status?: number } };
//       // Retry on network errors or 5xx server errors, but not on 4xx client errors
//       return !err.response || (err.response.status !== undefined && err.response.status >= 500);
//     },
//   });

//   // Decrypt response data
//   const decryptedData = await decryptFormSubmission(encryptedSubmission, localVault.encryptionKey);
//   const decryptedResponse: FormSubmission = JSON.parse(decryptedData);

//   // Save decrypted response to file
//   const fileHandle = await dataDirectoryHandle.getFileHandle(`${responseName}.json`, {
//     create: true,
//   });

//   const fileStream = await fileHandle.createWritable({ keepExistingData: false });
//   await fileStream.write(decryptedData);
//   await fileStream.close();

//   const fileNameMapping: ResponseFilenameMapping = new Map();

//   // check if there are files to download
//   if (decryptedResponse.attachments && decryptedResponse.attachments.length > 0) {
//     const attachmentsDirectoryHandle = await workingDirectoryHandle.getDirectoryHandle(
//       ATTACHMENTS_FOLDER,
//       {
//         create: true,
//       }
//     );

//     // download the files into their own folder
//     const responseAttachmentsDirectoryHandle = await attachmentsDirectoryHandle.getDirectoryHandle(
//       responseName,
//       {
//         create: true,
//       }
//     );

//     const downloadResults: AttachmentDownloadResult[] = [];

//     const responseAttachmentsWithRenameTo = deduplicateAttachmentFilenames(
//       decryptedResponse.attachments
//     );

//     // async download all attachments
//     await Promise.all(
//       responseAttachmentsWithRenameTo.map(async (attachment) => {
//         const res = await downloadAttachment(responseAttachmentsDirectoryHandle, attachment);
//         downloadResults.push(res);
//       })
//     );

//     // Build mapping of attachment ID to filenames
//     downloadResults.forEach(({ id, originalName, actualName, isPotentiallyMalicious }) => {
//       fileNameMapping.set(id, { originalName, actualName, isPotentiallyMalicious });
//     });
//   }

//   // Perform integrity check and confirm submission
//   await integrityCheckAndConfirm(responseName, dataDirectoryHandle, apiClient, logger);

//   return {
//     submissionId: responseName,
//     createdAt: new Date(decryptedResponse.createdAt).toISOString(),
//     rawAnswers: JSON.parse(decryptedResponse.answers),
//     attachments: fileNameMapping,
//   };
// };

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

const downloadAttachment = async (
  attachment: CompleteAttachment
): Promise<AttachmentDownloadResult> => {
  const response = await fetch(attachment.downloadLink);
  const localCache = await caches.open(LOCAL_CACHE_NAME);

  // Ensure the fetch was successful
  if (!response.ok) {
    throw new Error(
      `DownloadAttachment HTTP Error status: ${response.status} ${response.statusText}`
    );
  }
  await localCache.put(`/vault/${attachment.id}`, response);

  return {
    id: attachment.id,
    originalName: attachment.name,
    actualName: attachment.renameTo || attachment.name,
    isPotentiallyMalicious: attachment.isPotentiallyMalicious,
    md5: attachment.md5,
  };
};

const integrityCheckAndConfirm = async (
  submissionName: string,
  dataDirectoryHandle: FileSystemDirectoryHandle,
  apiClient: GCFormsApiClient,
  logger: ResponseDownloadLogger
) => {
  try {
    // Load file into memory
    const fileHandle = await dataDirectoryHandle.getFileHandle(`${submissionName}.json`);
    const file = await fileHandle.getFile();
    const fileContent = await file.text();
    const {
      answers,
      checksum,
      confirmationCode,
    }: { answers: string; checksum: string; confirmationCode: string } = JSON.parse(fileContent);

    // Calculate checksum
    const calculatedChecksum = await md5(answers);

    if (calculatedChecksum !== checksum) {
      throw new Error(`Checksum mismatch for submission ${submissionName}. File removed.`);
    }

    // If checksums match, confirm the submission
    await withRetry(() => apiClient.confirmFormSubmission(submissionName, confirmationCode), {
      maxRetries: 6,
      onRetry: (attempt, error) => {
        const cause = error instanceof Error && error.cause ? error.cause : null;
        logger.info(`Attempt ${attempt} to confirm submission ${submissionName} failed: ${error}`, {
          cause,
        });
      },
      onFinalFailure: async (error, totalAttempts) => {
        const cause = error instanceof Error && error.cause ? error.cause : null;
        logger.error(
          `Failed to confirm submission ${submissionName} after ${totalAttempts} attempts: ${error}`,
          { cause }
        );
      },
      isRetryable: (error) => {
        const err = error as { response?: { status?: number } };
        // Retry on network errors or 5xx server errors, but not on 4xx client errors
        return !err.response || (err.response.status !== undefined && err.response.status >= 500);
      },
    });
  } catch (error) {
    // Delete failed file from the directory
    await dataDirectoryHandle.removeEntry(`${submissionName}.json`);
    throw new Error(`Integrity check and confirm failed for submission ${submissionName}`, {
      cause: error,
    });
  }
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
