import { prisma, prismaErrors } from "@gcforms/database";

export async function getAppSetting(internalId: string) {
  const setting = await prisma.setting
    .findUnique({ where: { internalId }, select: { value: true } })
    .catch((error) => prismaErrors(error, null));

  return setting?.value ?? null;
}

export async function getAppSettingAsBoolean(internalId: string) {
  const value = await getAppSetting(internalId);
  return value === "true" || value?.toUpperCase() === "ON";
}
