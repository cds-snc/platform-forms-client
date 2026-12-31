import { getT } from "./server";

export const serverTranslation = async (
  ns?: string | string[],
  options?: { keyPrefix?: string; lang?: string }
) => {
  const result = await getT(ns, { keyPrefix: options?.keyPrefix, lng: options?.lang });

  return {
    ...result,
    t: result.i18n.getFixedT(result.lng, ns ?? "common", options?.keyPrefix),
  };
};
