type LogLevel = "info" | "warn" | "error";

export class ResponseDownloadLogger {
  private log(level: LogLevel, message: string, data?: unknown) {
    // eslint-disable-next-line no-console
    console["log"](`[${level.toUpperCase()}] ${message}`, data || "");
  }

  info(message: string, data?: unknown) {
    this.log("info", message, data);
  }

  warn(message: string, data?: unknown) {
    this.log("warn", message, data);
  }

  error(message: string, error?: unknown) {
    this.log("error", message, {
      error:
        error instanceof Error
          ? {
              message: error.message,
              stack: error.stack,
              name: error.name,
              cause: error.cause,
            }
          : error instanceof DOMException
            ? {
                message: error.message,
                name: error.name,
                code: error.code,
                cause: error.cause,
              }
            : error,
    });
  }
}
