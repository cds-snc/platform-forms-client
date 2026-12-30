"use client";

import { useT } from "next-i18next/client";
import type { UseTranslationOptions } from "react-i18next";

export function useTranslation(
  ns?: string | string[],
  options?: UseTranslationOptions<string> & { lang?: string }
) {
  const { lang, ...translationOptions } = options ?? {};
  return useT(ns, lang ? { ...translationOptions, lng: lang } : translationOptions);
}
