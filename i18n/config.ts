import { defineConfig } from "next-i18next";
import { defaultNS, fallbackLng, languages } from "./settings";

export const translationNamespaces: string[] = [
  "admin-accounts",
  "admin-branding",
  "admin-events",
  "admin-flags",
  "admin-forms",
  "admin-home",
  "admin-login",
  "admin-privileges",
  "admin-recent-signups",
  "admin-settings",
  "admin-templates",
  "admin-users",
  "admin-vault",
  "auth-verify",
  "browser-check",
  "captcha",
  "cognito-errors",
  "common",
  "confirmation",
  "deactivated",
  "error",
  "form-builder-responses",
  "form-builder",
  "form-closed",
  "login",
  "logout",
  "manage-form-access",
  "my-forms",
  "policy",
  "profile",
  "reset-password",
  "response-api",
  "restricted-access",
  "review",
  "setup-security-questions",
  "signup",
  "sla",
  "terms",
  "unable-to-process",
  "unlock-publishing",
];

const i18nConfig = defineConfig({
  supportedLngs: languages,
  fallbackLng,
  defaultNS,
  ns: translationNamespaces,
  localeInPath: "internal",
  localeParamName: "locale",
  resourceLoader: (language, namespace) => import(`./translations/${language}/${namespace}.json`),
  i18nextOptions: {
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  },
});

export default i18nConfig;
