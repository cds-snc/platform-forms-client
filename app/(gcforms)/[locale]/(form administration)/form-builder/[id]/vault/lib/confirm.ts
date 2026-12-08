import { logMessage } from "@lib/logger";
import { BlobReader, TextWriter, ZipReader } from "@zip.js/zip.js";
import { md5, createMD5 } from "hash-wasm";
import {
  ATTACHMENTS_FOLDER,
  MAPPING_FILENAME,
  MALICIOUS_ATTACHMENTS_FOLDER,
  RAW_RESPONSE_FOLDER,
  SOURCE_FOLDER,
} from "./constants";
import { SubmissionRecord } from "./localVault";
import { ResponseFilenameMapping } from "./processResponse";
import { ExtendMapValue } from "@lib/tsUtils";
import { GCFormsApiClient } from "./apiClient";
import { withRetry } from "@root/lib/utils/retry";
import { ResponseDownloadLogger } from "./logger";
interface LoadedSubmission extends Partial<SubmissionRecord> {
  checksum: string;
  submissionId: string;
  confirmationCode: string;
  rawAnswers: SubmissionRecord["rawAnswers"];
}

type ExtendedFilenameMapping = ExtendMapValue<ResponseFilenameMapping, { filePath: string }>;

const logger = new ResponseDownloadLogger();

const parseRawResponse = (filename: string, content: string): LoadedSubmission => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(`Invalid JSON in "${filename}"`);
  }

  const { rawAnswers, checksum, confirmationCode, submissionId, attachments } = (parsed ??
    {}) as Partial<SubmissionRecord>;
  if (
    typeof rawAnswers !== "object" ||
    typeof checksum !== "string" ||
    typeof confirmationCode !== "string" ||
    typeof submissionId !== "string"
  ) {
    throw new Error(`Missing required properties in "${filename}"`);
  }

  return { rawAnswers, checksum, confirmationCode, submissionId, attachments };
};

export const verifyZipWithChecksums = async (
  file: File,
  apiClient: GCFormsApiClient,
  incrementConfirmed: () => void,
  setMode: (val: "Validating" | "Confirming") => void
) => {
  const zipReader = new ZipReader(new BlobReader(file), {
    checkCrc32: true,
    checkOverlappingEntry: true,
    strictness: "strict",
  });

  const hasher = await createMD5();

  const fileHashMap = new Map<string, string>();

  const verificationMap = new Map<
    string,
    {
      hashMatch: boolean;
      confirmationCode: string;
      attachments?: ExtendedFilenameMapping;
    }
  >();
  const couldNotConfirm: { responseId: string; reason: string }[] = [];

  try {
    setMode("Validating");
    for await (const entry of zipReader.getEntriesGenerator()) {
      let entryType: "attachment" | "response" | "mapping";

      switch (true) {
        case entry.directory:
          continue;
        case entry.filename.startsWith(`${SOURCE_FOLDER}/${RAW_RESPONSE_FOLDER}/`) &&
          entry.filename.endsWith(".json"):
          entryType = "response";
          break;

        case entry.filename.startsWith(`${ATTACHMENTS_FOLDER}/`) &&
          entry.filename !== MAPPING_FILENAME:
          entryType = "attachment";
          break;

        default:
          continue;
      }

      logMessage.debug(`fileName: ${entry.filename}`);

      // Figure out how to ensure file md5 matches without confirming the response

      switch (entryType) {
        case "response": {
          // Decompresses entry and verifies ZIP's internal CRC-32
          const content = await entry.getData(new TextWriter());
          const { rawAnswers, checksum, confirmationCode, submissionId, attachments } =
            parseRawResponse(entry.filename, content);

          const actualMd5 = await md5(JSON.stringify(rawAnswers));
          let hashMatch = true;

          if (actualMd5 !== checksum.toLowerCase()) {
            logMessage.error(
              `Checksum mismatch for ${entry.filename}: expected ${checksum}, got ${actualMd5}`
            );
            hashMatch = false;
          }
          const data = {
            hashMatch,
            confirmationCode: confirmationCode,
            attachments: new Map() as ExtendedFilenameMapping,
          };

          attachments?.forEach((value, fileId) => {
            const filePath = value.isPotentiallyMalicious
              ? `${ATTACHMENTS_FOLDER}/${MALICIOUS_ATTACHMENTS_FOLDER}/${submissionId}/${value.actualName}`
              : `${ATTACHMENTS_FOLDER}/${submissionId}/${value.actualName}`;
            data.attachments.set(fileId, { ...value, filePath });
          });

          verificationMap.set(submissionId, data);

          continue;
        }

        case "attachment": {
          hasher.init();

          const hashSink = new WritableStream({
            write(chunk) {
              hasher.update(chunk);
            },
          });

          await entry.getData(hashSink);

          const computedHash = hasher.digest("hex").toLocaleLowerCase();

          fileHashMap.set(entry.filename, computedHash);
        }
      }
    }

    // All files have been read - check hashes and confirm
    setMode("Confirming");
    for await (const [responseId, data] of verificationMap) {
      const { attachments, confirmationCode, hashMatch } = data;
      if (!hashMatch) {
        couldNotConfirm.push({
          responseId,
          reason: `${responseId}.json did not match expected hash`,
        });
        continue;
      }
      // check attached file integrity match
      let fileCheck = true;

      for (const data of attachments?.values() ?? []) {
        const { filePath, md5 } = data;
        const computedHash = fileHashMap.get(filePath);
        if (computedHash !== md5) {
          couldNotConfirm.push({
            responseId,
            reason: `${responseId} contains a file ${filePath} that did not match the expected hash`,
          });
          fileCheck = false;
        }
      }
      // If one of the files failed do not confirm
      if (!fileCheck) {
        continue;
      }

      await withRetry(() => apiClient.confirmFormSubmission(responseId, confirmationCode), {
        maxRetries: 6,
        onRetry: (attempt, error) => {
          const cause = error instanceof Error && error.cause ? error.cause : null;
          logger.info(`Attempt ${attempt} to confirm submission ${responseId} failed: ${error}`, {
            cause,
          });
        },
        onFinalFailure: async (error, totalAttempts) => {
          const cause = error instanceof Error && error.cause ? error.cause : null;
          logger.error(
            `Failed to confirm submission ${responseId} after ${totalAttempts} attempts: ${error}`,
            { cause }
          );
        },
        isRetryable: (error) => {
          const err = error as { response?: { status?: number } };
          // Retry on network errors or 5xx server errors, but not on 4xx client errors
          return !err.response || (err.response.status !== undefined && err.response.status >= 500);
        },
      });
      incrementConfirmed();
    }

    return { valid: true, couldNotConfirm };
  } catch (err) {
    logMessage.error(err);
    return { valid: false, error: (err as Error).message, couldNotConfirm };
  } finally {
    await zipReader.close();
  }
};
