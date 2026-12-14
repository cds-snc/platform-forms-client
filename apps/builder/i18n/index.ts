import { getT } from "./server";

export const serverTranslation = (
  ns?: string | string[],
  options?: { keyPrefix?: string; lang?: string }
) => getT(ns, { keyPrefix: options?.keyPrefix, lng: options?.lang });
