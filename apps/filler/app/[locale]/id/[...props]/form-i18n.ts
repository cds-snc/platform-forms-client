"use client";

import { formComponentResources } from "@gcforms/form-components";
import type { Language } from "@gcforms/types";
import { createInstance, type i18n } from "i18next";
import enCommon from "@fillerI18n/translations/en/common.json";
import frCommon from "@fillerI18n/translations/fr/common.json";
import enFormBuilder from "@fillerI18n/translations/en/form-builder.json";
import frFormBuilder from "@fillerI18n/translations/fr/form-builder.json";

function mergeResources(
  base: Record<string, unknown>,
  local: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(local)])].map((key) => {
      const baseValue = base[key];
      const localValue = local[key];
      if (
        baseValue &&
        localValue &&
        typeof baseValue === "object" &&
        typeof localValue === "object" &&
        !Array.isArray(baseValue) &&
        !Array.isArray(localValue)
      ) {
        return [
          key,
          mergeResources(
            baseValue as Record<string, unknown>,
            localValue as Record<string, unknown>,
          ),
        ];
      }
      return [key, localValue === undefined ? baseValue : localValue];
    }),
  );
}

export function createFormI18n(language: Language): i18n {
  const instance = createInstance();
  void instance.init({
    defaultNS: "common",
    fallbackLng: "en",
    initAsync: false,
    lng: language,
    ns: ["common", "confirmation", "form-closed", "form-builder", "review"],
    resources: {
      en: {
        ...formComponentResources.en,
        common: mergeResources(formComponentResources.en.common, enCommon),
        "form-builder": mergeResources(
          formComponentResources.en["form-builder"],
          enFormBuilder,
        ),
      },
      fr: {
        ...formComponentResources.fr,
        common: mergeResources(formComponentResources.fr.common, frCommon),
        "form-builder": mergeResources(
          formComponentResources.fr["form-builder"],
          frFormBuilder,
        ),
      },
    },
  });
  return instance;
}
