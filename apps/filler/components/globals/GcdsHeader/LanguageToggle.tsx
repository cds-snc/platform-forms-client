"use client";

import { type Language } from "@fillerI18n/settings";
import { useTranslation } from "@fillerI18n/client";
import { usePathname, useSearchParams } from "next/navigation";
import { LanguageToggleScript } from "./LanguageToggleScript";

const toggledLang = (language: Language) => {
  return language === "en" ? "fr" : "en";
};

export const LanguageToggle = ({
  pathname: providedPathname,
  language,
}: {
  pathname?: string;
  language?: Language;
}) => {
  const { t, i18n } = useTranslation("common");
  const pathname = usePathname() ?? providedPathname ?? "";
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const currentLanguage = language ?? (i18n.language as Language);
  const pathWithoutLocale = pathname.replace(/^\/(en|fr)(?=\/|$)/, "") || "/";

  const lang = {
    en: {
      text: "English",
      abbr: "en",
      link: `/en${pathWithoutLocale === "/" ? "" : pathWithoutLocale}`,
    },
    fr: {
      text: "Français",
      abbr: "fr",
      link: `/fr${pathWithoutLocale === "/" ? "" : pathWithoutLocale}`,
    },
  };

  const displayLang = lang[toggledLang(currentLanguage)];

  return (
    <div className="brand__toggle">
      <div className="gcds-lang-toggle">
        <h2 id="lang-toggle__heading" className="sr-only">
          {t("lang-toggle")}
        </h2>
        <a id="lang-toggle-link" href={`${displayLang.link}${query ? `?${query}` : ""}`} lang={displayLang.abbr}>
          <span>{displayLang.text}</span>
          <abbr title={displayLang.text}>{displayLang.abbr}</abbr>
        </a>
      </div>
      {/* Include client script */}
      <LanguageToggleScript />
    </div>
  );
};
