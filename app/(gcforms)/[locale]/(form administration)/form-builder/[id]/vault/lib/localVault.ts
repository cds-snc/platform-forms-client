import { logMessage } from "@lib/logger";
import { Response, VaultStatus } from "@lib/types";
import { ResponseFilenameMapping } from "./processResponse";

const FILE_STORE = "files";
const RESPONSE_STORE = "responses";
export const LOCAL_CACHE_NAME = "gcforms-virtual-files";

///////////////////////////////////////////////
// Utils and type guards
///////////////////////////////////////////////

async function requestPersistentStorage() {
  if (navigator.storage && navigator.storage.persisted && navigator.storage.persist) {
    const isPersisted = await navigator.storage.persisted();
    if (isPersisted) {
      logMessage.info("Storage is already persistent.");
      return true;
    }

    const permissionGranted = await navigator.storage.persist();
    if (permissionGranted) {
      logMessage.info("Persistent storage granted.");
      return true;
    } else {
      logMessage.warn("Persistent storage denied.");
      return false;
    }
  }
}

export type SubmissionRecord = {
  submissionId: string;
  confirmationCode: string;
  checksum: string;
  createdAt: string;
  rawAnswers: Record<string, Response>;
  attachments: ResponseFilenameMapping;
  version: number;
  status: VaultStatus;
};

export type FileRecord = {
  originalName: string;
  actualName: string;
  isPotentiallyMalicious: boolean;
  id: string;
  fileContents: Blob;
};

///////////////////////////////////////////////
// Crypto for IndexedDB encryption / decryption
///////////////////////////////////////////////

export class EncryptedVault {
  public encryptionKey: CryptoKey;
  public db: IDBDatabase;
  private formId: string;

  private constructor(encryptionKey: CryptoKey, db: IDBDatabase, formId: string) {
    this.encryptionKey = encryptionKey;
    this.db = db;
    this.formId = formId;
  }

  public static async init(key: CryptoKey, formId: string) {
    await requestPersistentStorage();
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const initRequest = indexedDB.open(formId, 1);
      initRequest.onerror = () => {
        logMessage.error(initRequest.error);
        reject();
      };

      initRequest.onsuccess = () => {
        resolve(initRequest.result);
        logMessage.info("Created indexedDB instance");
      };

      // Also fires on first initialization
      initRequest.onupgradeneeded = () => {
        const db = initRequest.result;
        const responseStore = db.createObjectStore(RESPONSE_STORE, { keyPath: "submissionId" });
        db.createObjectStore(FILE_STORE, {
          keyPath: "id",
        });
        responseStore.createIndex("by_version", "version", { unique: false });
      };
    });

    return new EncryptedVault(key, db, formId);
  }

  public async addRecord(record: SubmissionRecord) {
    return new Promise<void>(async (resolve) => {
      const localCache = await caches.open(LOCAL_CACHE_NAME);

      // eslint-disable-next-line no-await-in-loop
      const filePromises: FileRecord[] = await Promise.all(
        Array.from(record.attachments, async ([key, attachment]) => {
          return localCache.match(`/vault/${key}`).then(async (res) => {
            const fileData = await res?.blob();
            if (!fileData) {
              throw new Error(`File /vault/${key} not found`);
            }
            return { ...attachment, id: key, fileContents: fileData };
          });
        })
      );

      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readwrite");
      const responseStore = transaction.objectStore(RESPONSE_STORE);
      const fileStore = transaction.objectStore(FILE_STORE);

      const req = responseStore.put(record);
      filePromises.forEach((entry) => {
        const fileReq = fileStore.put(entry);

        fileReq.onsuccess = async () => {
          logMessage.info(`File ${entry.id} stored`);
          await localCache.delete(`/vault/${entry.id}`);
        };
      });
      req.onsuccess = () => {
        logMessage.info(`Record: ${record.submissionId} stored`);
      };

      transaction.oncomplete = () => {
        resolve();
      };
    });
  }

  public async getRecord(submissionId: string) {
    return new Promise<SubmissionRecord | undefined>(async (resolve) => {
      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readwrite");
      const responseStore = transaction.objectStore(RESPONSE_STORE);

      let submission: SubmissionRecord;

      const submissionReq = responseStore.get(submissionId);

      submissionReq.onsuccess = () => {
        logMessage.info(`Record: ${submissionId} retrieved`);
        submission = submissionReq.result;
      };

      transaction.oncomplete = () => {
        resolve(submission);
      };
    });
  }

  public async getRecords(submissionIds: IDBValidKey[]) {
    return new Promise<Map<IDBValidKey, SubmissionRecord | undefined>>(async (resolve) => {
      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readwrite");
      const responseStore = transaction.objectStore(RESPONSE_STORE);

      const submissions = new Map<IDBValidKey, SubmissionRecord>();
      submissionIds.forEach((submissionId) => {
        const submissionReq = responseStore.get(submissionId);

        submissionReq.onsuccess = () => {
          logMessage.info(`Record: ${submissionId} retrieved`);
          submissions.set(submissionId, submissionReq.result);
        };
      });

      transaction.oncomplete = () => {
        resolve(submissions);
      };
    });
  }

  public async getFile(fileId: string) {
    return new Promise<FileRecord | undefined>(async (resolve) => {
      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readwrite");
      const fileStore = transaction.objectStore(FILE_STORE);

      const fileReq = fileStore.get(fileId);
      let file: FileRecord;

      fileReq.onsuccess = () => {
        logMessage.info(`File: ${fileId} retrieved`);
        file = fileReq.result;
      };

      transaction.oncomplete = () => {
        resolve(file);
      };
    });
  }

  public async getFiles(fileIds: string[]) {
    return new Promise<Map<string, FileRecord | undefined>>(async (resolve) => {
      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readwrite");
      const fileStore = transaction.objectStore(FILE_STORE);

      const files = new Map<string, FileRecord>();
      fileIds.forEach((fileId) => {
        const submissionReq = fileStore.get(fileId);

        submissionReq.onsuccess = () => {
          logMessage.info(`Record: ${fileId} retrieved`);
          files.set(fileId, submissionReq.result);
        };
      });

      transaction.oncomplete = () => {
        resolve(files);
      };
    });
  }

  public async getAvailableVersions() {
    return new Promise<string[]>((resolve) => {
      const indexKeys: string[] = [];

      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readonly");
      const responseStore = transaction.objectStore(RESPONSE_STORE);

      const versionIndex = responseStore.index("by_version");
      // Use "nextunique" instead of "next" if you only want distinct values
      const request = versionIndex.openKeyCursor(null, "nextunique");

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          // cursor.key is the indexed value; cursor.primaryKey is the store's primary key
          logMessage.debug(`cursor.key: ${cursor.key}`);
          indexKeys.push(cursor.key as string);
          cursor.continue();
        } else {
          resolve(indexKeys);
        }
      };
    });
  }

  public async getSubmissionIdsForVersion(version: number) {
    return new Promise<IDBValidKey[]>((resolve) => {
      let ids: IDBValidKey[] = [];
      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readonly");
      const responseStore = transaction.objectStore(RESPONSE_STORE);

      const versionIndex = responseStore.index("by_version");
      const request = versionIndex.getAllKeys(IDBKeyRange.only(version));

      request.onsuccess = () => {
        ids = request.result;
      };
      transaction.oncomplete = () => {
        resolve(ids);
      };
    });
  }

  public async removeRecord(recordId: string) {
    return new Promise<void>(async (resolve) => {
      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readwrite");
      const responseStore = transaction.objectStore(RESPONSE_STORE);
      const fileStore = transaction.objectStore(FILE_STORE);

      const req = responseStore.get(recordId);

      req.onsuccess = () => {
        const record: SubmissionRecord = req.result;
        for (const fileId of record.attachments.keys()) {
          const fileReq = fileStore.delete(fileId);
          fileReq.onsuccess = () => {
            logMessage.info(`File: ${fileId} deleted`);
          };
        }
        const delReq = responseStore.delete(recordId);

        delReq.onsuccess = () => {
          logMessage.info(`Record: ${record.submissionId} deleted`);
        };
      };

      transaction.oncomplete = () => {
        resolve();
      };
    });
  }
}
