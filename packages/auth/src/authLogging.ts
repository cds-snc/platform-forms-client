import type { AuthLogger } from "./types";

export function formatAuthError(error: Error): string {
  const type =
    "type" in error && typeof error.type === "string" ? error.type : error.name;
  const cause = error.cause;
  const causeError =
    cause instanceof Error
      ? cause
      : typeof cause === "object" &&
          cause !== null &&
          "err" in cause &&
          cause.err instanceof Error
        ? cause.err
        : undefined;

  const causeMessage = causeError
    ? `; cause: ${causeError.name}: ${causeError.message}`
    : "";

  return `NextAuth error [${type}]: ${error.message}${causeMessage}`;
}

export function createAuthDebugLogger(logMessage: AuthLogger) {
  return function logNextAuthError(code: string, ...message: unknown[]) {
    const details = message
      .map((entry) =>
        entry instanceof Error
          ? `${entry.name}: ${entry.message}`
          : JSON.stringify(entry),
      )
      .join(" ");

    if (details) {
      logMessage.info(`NextAuth debug details for ${code}: ${details}`);
    }
  };
}
