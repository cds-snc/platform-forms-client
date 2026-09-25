import { prisma, prismaErrors } from "@gcforms/database";

import { AuditLogAccessDeniedDetails, AuditLogDetails, logEvent } from "./auditLogs";
import { logMessage } from "@lib/logger";
import { settingCheck, settingPut, settingDelete } from "@lib/cache/settingCache";

export const getAppSetting = async (internalId: string) => {
  const cachedSetting = await settingCheck(internalId);
  if (cachedSetting) return cachedSetting;

  const uncachedSetting = await prisma.setting
    .findUnique({
      where: {
        internalId,
      },
      select: {
        value: true,
      },
    })
    .catch((e) => prismaErrors(e, null));

  if (uncachedSetting?.value) {
    settingPut(internalId, uncachedSetting.value);
  }
  return uncachedSetting?.value ?? null;
};

export const getAppSettingAsBoolean = async (internalId: string) => {
  const value = await getAppSetting(internalId);
  return value === "true";
};
