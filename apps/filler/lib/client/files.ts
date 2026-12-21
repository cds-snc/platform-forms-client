import type { FileInput, FileInputResponse, Responses } from "@gcforms/types";
import { md5 } from "hash-wasm";

export function isFileInput(response: unknown): response is FileInput {
  return (
    response !== null &&
    typeof response === "object" &&
    "name" in response &&
    "size" in response &&
    "content" in response &&
    typeof response.name === "string" &&
    typeof response.size === "number" &&
    response.content instanceof ArrayBuffer
  );
}

export function hasFiles(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  if (isFileInput(value)) return true;
  return (Array.isArray(value) ? value : Object.values(value)).some(hasFiles);
}

export function copyObjectExcludingFileContent(values: Responses) {
  const fileObjects: Record<string, FileInput> = {};

  function copy<T>(value: T): T {
    if (isFileInput(value)) {
      const id = crypto.randomUUID();
      fileObjects[id] = value;
      return { id, name: value.name, size: value.size } as T;
    }
    if (Array.isArray(value)) return value.map(copy) as T;
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, child]) => [key, copy(child)]),
      ) as T;
    }
    return value;
  }

  return {
    valuesWithoutFileContent: copy(values) as Responses,
    fileObjects,
  };
}

export async function generateFileChecksums(
  fileObjects: Record<string, FileInput>,
) {
  return Object.fromEntries(
    await Promise.all(
      Object.entries(fileObjects).map(async ([id, file]) => [
        id,
        await md5(new Uint8Array(file.content)),
      ]),
    ),
  );
}

export function isEmptyFileResponse(
  value: unknown,
): value is FileInputResponse {
  return Boolean(
    value &&
    typeof value === "object" &&
    "name" in value &&
    value.name === undefined &&
    "size" in value &&
    value.size === undefined,
  );
}
