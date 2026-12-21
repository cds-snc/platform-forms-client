import type { Language } from "@gcforms/types";

export const LocalizedElementProperties = {
  TITLE: "title",
  DESCRIPTION: "description",
  PLACEHOLDER: "placeholder",
  EXIT_URL: "exitUrl",
  ROW_TITLE: "rowTitle",
  ADD_BUTTON_TEXT: "addButtonText",
  REMOVE_BUTTON_TEXT: "removeButtonText",
} as const;

export function getLocalizedProperty<LocalizedProperty extends string>(
  field: LocalizedProperty,
  language: Language = "en",
): `${LocalizedProperty}${Capitalize<Language>}` {
  const localizedLanguage = (language.charAt(0).toUpperCase() +
    language.slice(1)) as Capitalize<Language>;
  return `${field}${localizedLanguage}`;
}

export function dateHasPast(timestamp: number) {
  return Date.now() > timestamp;
}

export const shouldCheckCaptcha = (
  isPublished: boolean,
  hCaptchaEnabledSetting = false,
) =>
  process.env.NODE_ENV !== "development" &&
  process.env.NEXT_PUBLIC_APP_ENV !== "test" &&
  isPublished &&
  hCaptchaEnabledSetting;
