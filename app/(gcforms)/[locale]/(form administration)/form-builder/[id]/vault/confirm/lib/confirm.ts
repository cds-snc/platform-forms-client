import { logMessage } from "@lib/logger";
import { BlobReader, ZipReader } from "@zip.js/zip.js";
import { createSHA256 } from "hash-wasm";

export const verifyZipWithChecksums = async (file: File) => {
  const zipReader = new ZipReader(new BlobReader(file), {
    checkCrc32: true,
    checkOverlappingEntry: true,
    strictness: "strict",
  });

  try {
    for await (const entry of zipReader.getEntriesGenerator()) {
      if (entry.directory) continue;

      logMessage.debug(`fileName: ${entry.filename}`);

      // const expectedHex = expectedHashes[entry.filename]?.toLowerCase();
      // if (!expectedHex) {
      //   throw new Error(`Missing expected checksum for "${entry.filename}"`);
      // }

      const expectedHex = "fakehex";

      const hasher = await createSHA256();

      // Stream decompressed chunks straight into the hasher
      const hashSink = new WritableStream({
        write(chunk) {
          hasher.update(chunk);
        },
      });

      // 1. Decompresses entry, feeds chunks to hasher, and verifies ZIP's internal CRC-32
      await entry.getData(hashSink);

      // 2. Compare computed hash against stored checksum
      const actualHex = hasher.digest("hex");
      if (actualHex !== expectedHex) {
        throw new Error(
          `Checksum mismatch for "${entry.filename}": expected ${expectedHex}, got ${actualHex}`
        );
      }
    }

    await zipReader.close();
    return { valid: true };
  } catch (err) {
    await zipReader.close();
    return { valid: false, error: (err as Error).message };
  }
};
