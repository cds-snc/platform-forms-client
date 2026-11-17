import { logMessage } from "@lib/logger";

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
        db.createObjectStore(RESPONSE_STORE, { keyPath: "submissionId" });
        db.createObjectStore(FILE_STORE, {
          keyPath: "id",
        });
      };
    });

    return new EncryptedVault(key, db, formId);
  }

  public async addRecord(record: {
    submissionId: string;
    confirmationCode: string;
    checksum: string;
    createdAt: string;
    rawAnswers: Record<string, unknown>;
    attachments: ResponseFilenameMapping;
  }) {
    return new Promise<void>(async (resolve) => {
      const localCache = await caches.open(LOCAL_CACHE_NAME);

      // eslint-disable-next-line no-await-in-loop
      const filePromises = await Promise.all(
        Array.from(record.attachments, async ([key, attachment]) => {
          return localCache.match(`/vault/${key}`).then(async (res) => {
            const fileData = await res?.blob();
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
}
