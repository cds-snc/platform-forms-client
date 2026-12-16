import type { JWT } from "next-auth/jwt";
import type { Session } from "next-auth";

export interface AuthLogger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  debug(message: string): void;
}

export type SendAuthEmail = (input: {
  to: string[];
  subject: string;
  body: string;
  options?: { bypassNotificationPipeline?: boolean };
}) => Promise<void>;

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    name: string;
    email: string;
    profile?: {
      givenName?: string;
      familyName?: string;
      preferredUsername?: string;
      emailVerified?: boolean;
    };
    provider?: string;
    issuer?: string;
    accountUrl?: string;
    lastLoginTime?: Date;
    acceptableUse?: boolean;
    hasSecurityQuestions?: boolean;
    newlyRegistered?: boolean;
    deactivated?: boolean;
  }
}

export type { JWT };
export type { Session };
