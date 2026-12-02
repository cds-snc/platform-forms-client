
import { Language } from "@gcforms/types";

export function getLocalizedProperty<LocalizedProperty extends string>(
  field: LocalizedProperty,
  lang: Language = "en"
): `${LocalizedProperty}${Capitalize<Language>}` {
  const langUpperCaseFirst = (lang.charAt(0).toUpperCase() + lang.slice(1)) as Capitalize<Language>;
  return `${field}${langUpperCaseFirst}`;
}
