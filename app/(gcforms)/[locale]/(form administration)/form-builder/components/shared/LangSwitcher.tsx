"use client";
import React from "react";
import { useTranslation } from "@i18n/client";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { ToggleLeft, ToggleRight } from "@serverComponents/icons";

interface LangSwitcherProps {
  descriptionLangKey: string;
}

export const LangSwitcher = (props: LangSwitcherProps) => {
  const { descriptionLangKey } = props;
  const { t } = useTranslation("form-builder");
  const { toggleTranslationLanguagePriority, translationLanguagePriority } = useTemplateStore(
    (s) => ({
      translationLanguagePriority: s.translationLanguagePriority,
      toggleTranslationLanguagePriority: s.toggleTranslationLanguagePriority,
    })
  );

  const selectedLanguageId = React.useId();

  return (
    <div className="flex items-baseline">
      <span className="mr-2 text-sm font-bold whitespace-nowrap">{t(descriptionLangKey)}</span>
      <button
        type="button"
        data-testid="lang-switcher"
        aria-label={`${t(descriptionLangKey)}: ${t("english")} / ${t("french")}`}
        aria-describedby={selectedLanguageId}
        onClick={toggleTranslationLanguagePriority}
        className="cursor-pointer whitespace-nowrap"
      >
        <span
          id={translationLanguagePriority === "en" ? selectedLanguageId : undefined}
          className="mr-1 text-sm"
        >
          {t("english")}
        </span>
        <span aria-hidden="true">
          {translationLanguagePriority === "en" ? (
            <ToggleLeft className="inline-block w-12 fill-violet-300" />
          ) : (
            <ToggleRight className="inline-block w-12 fill-fuchsia-300" />
          )}
        </span>
        <span
          id={translationLanguagePriority === "fr" ? selectedLanguageId : undefined}
          className="ml-1 text-sm"
        >
          {t("french")}
        </span>
      </button>
    </div>
  );
};
