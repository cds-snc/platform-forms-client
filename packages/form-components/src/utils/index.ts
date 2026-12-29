import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Language } from "../types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLocalizedProperty<T extends string>(
  field: T,
  language: Language = "en"
): `${T}${Capitalize<Language>}` {
  const suffix = `${language.charAt(0).toUpperCase()}${language.slice(1)}`;
  return `${field}${suffix}` as `${T}${Capitalize<Language>}`;
}

export function safeJSONParse<T>(...args: Parameters<typeof JSON.parse>): T | undefined {
  try {
    return JSON.parse(...args);
  } catch {
    return undefined;
  }
}
