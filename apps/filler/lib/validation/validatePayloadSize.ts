import type { Response } from "@fillerLib/types";

const MAX_RESPONSE_SIZE = 380 * 1024;

export function validatePayloadSize(
  responses: Record<string, Response>,
  maxPayloadSize = MAX_RESPONSE_SIZE,
) {
  try {
    return new Blob([JSON.stringify(responses)]).size <= maxPayloadSize;
  } catch {
    return false;
  }
}
