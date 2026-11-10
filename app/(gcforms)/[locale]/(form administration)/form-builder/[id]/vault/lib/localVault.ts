import { logMessage } from "@lib/logger";

import { ResponseFilenameMapping } from "./processResponse";

const FILE_STORE = "files";
const RESPONSE_STORE = "responses";
export const LOCAL_CACHE_NAME = "gcforms-virtual-files";

///////////////////////////////////////////////
// Utils and type guards
///////////////////////////////////////////////

const shouldRunModuleOnInit = () => {
  if (typeof window !== "undefined") {
    return true;
  }
  return false;
};

///////////////////////////////////////////////
// Crypto for IndexedDB encryption / decryption
///////////////////////////////////////////////

export class EncryptedVault {
  public encryptionKey: CryptoKey;
  public db: IDBDatabase;

  private constructor(encryptionKey: CryptoKey, db: IDBDatabase) {
    this.encryptionKey = encryptionKey;
    this.db = db;
  }

  public static async init(key: CryptoKey) {
    if (!shouldRunModuleOnInit()) {
      return {} as EncryptedVault;
    }
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const initRequest = indexedDB.open("GCForms", 1);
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

    return new EncryptedVault(key, db);
  }

  public async addRecords(
    records: {
      submissionId: string;
      confirmationCode: string;
      checksum: string;
      createdAt: string;
      rawAnswers: Record<string, unknown>;
      attachments: ResponseFilenameMapping;
    }[]
  ) {
    return new Promise<string[]>(async (resolve) => {
      const ledger: string[] = [];
      const localCache = await caches.open(LOCAL_CACHE_NAME);
      const transaction = this.db.transaction([RESPONSE_STORE, FILE_STORE], "readwrite");

      const responseStore = transaction.objectStore(RESPONSE_STORE);
      const fileStore = transaction.objectStore(FILE_STORE);

      records.forEach((record) => {
        record.attachments.forEach(async (attachment, key) => {
          const file = await localCache.match(`/response-beta/${key}`);
          const fileReq = fileStore.put({ ...attachment, fileContents: await file?.blob() });
          fileReq.onsuccess = () => {
            logMessage.info(`File ${key} stored`);
          };
        });

        const req = responseStore.put(record);

        req.onsuccess = () => {
          logMessage.info(`Record: ${record.submissionId} stored`);
        };
      });

      transaction.oncomplete = () => {
        resolve(ledger);
      };
    });
  }
}
