import React from "react";
import { serverTranslation } from "@fillerI18n";

export const SkipLink = async ({ language }: { language?: string } = {}) => {
  const { t } = await serverTranslation("common", language ? { lang: language } : undefined);

  return (
    <div id="skip-link-container">
      <a href="#content" id="skip-link">
        {t("skip-link")}
      </a>
    </div>
  );
};
