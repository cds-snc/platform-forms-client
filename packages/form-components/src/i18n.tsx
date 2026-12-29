"use client";

export { I18nextProvider as FormTranslationProvider, useTranslation } from "react-i18next";
import en from "./locales/en.json";
import fr from "./locales/fr.json";

export const formComponentResources = { en, fr };
