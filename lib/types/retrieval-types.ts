import { Responses } from "@lib/types";

export const VaultStatus = {
  NEW: "New",
  DOWNLOADED: "Downloaded",
  CONFIRMED: "Confirmed",
  PROBLEM: "Problem",
} as const;
export type VaultStatus = (typeof VaultStatus)[keyof typeof VaultStatus];

export type VaultSubmission = {
  formID: string;
  submissionID: string;
  formSubmission: Responses;
  fileAttachments?: VaultFileAttachment[];
  securityAttribute: string;
  createdAt: number;
  status: VaultStatus;
  confirmationCode: string;
  name: string;
  lastDownloadedBy: string;
  formSubmssionLanguage?: string;
  confirmedAt?: number;
  downloadedAt?: number;
  removedAt?: number;
};

export const ScanStatus = {
  NO_THREATS_FOUND: "NO_THREATS_FOUND",
  THREATS_FOUND: "THREATS_FOUND",
} as const;
export type ScanStatus = (typeof ScanStatus)[keyof typeof ScanStatus];

export type VaultFileAttachment = {
  id: string;
  name: string;
  path: string;
  scanStatus: ScanStatus;
  isPotentiallyMalicious: boolean;
  md5: string;
};

export type VaultSubmissionOverview = {
  formID: string;
  name: string;
  createdAt: number;
  status: VaultStatus;
  version: number;
};

export type StartFromExclusiveResponse = {
  name: string;
  status: string;
  createdAt: number;
};
