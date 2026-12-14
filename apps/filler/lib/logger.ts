import pino from "pino";

export type AppLogger = {
  debug(message: string | Record<string, unknown>): void;
  info(message: string): void;
  warn(message: string): void;
  error(message: unknown): void;
};

const logger = pino({
  level: process.env.NODE_ENV === "development" ? "debug" : "info",
  browser: {
    asObject: true,
    serialize: true,
  },
  formatters: {
    level: (label) => ({ level: label }),
  },
  base: null,
});

export const logMessage: AppLogger = {
  debug: (message) => logger.debug(message),
  info: (message) => logger.info(message),
  warn: (message) => logger.warn(message),
  error: (message) => {
    if (message instanceof Error) {
      logger.error(message.message);
    } else if (typeof message === "string") {
      logger.error(message);
    } else {
      logger.error(JSON.stringify(message));
    }
  },
};
