import { defineConfig } from "next-i18next";
import { defaultNS, fallbackLng, languages } from "./settings";

export const translationNamespaces = [
  "common",
  "terms",
  "sla",
  "error",
  "form-builder",
  "confirmation",
  "form-closed",
  "review",
  "captcha",
];

const i18nConfig = defineConfig({
  supportedLngs: languages,
  fallbackLng,
  defaultNS,
  ns: translationNamespaces,
  localeInPath: "internal",
  localeParamName: "locale",
  resourceLoader: (language, namespace) =>
    namespace === "form-builder"
      ? import(`./translations/${language}/${namespace}.json`)
      : import(`../../builder/i18n/translations/${language}/${namespace}.json`),
  i18nextOptions: {
    interpolation: { escapeValue: false },
    react: { useSuspense: true },
  },
});

export default i18nConfig;
