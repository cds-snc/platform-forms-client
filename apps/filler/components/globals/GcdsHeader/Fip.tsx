import { type Language } from "@fillerI18n/settings";
import { serverTranslation } from "@fillerI18n";

import { SignatureEn } from "./assets/SignatureEn";
import { SignatureFr } from "./assets/SignatureFr";

export const Fip = async ({ language }: { language: Language }) => {
  const { t } = await serverTranslation("common", { lang: language });

  const link = t("fip.link", { lng: language });

  return (
    <div className="gcds-signature brand__signature">
      <a href={link}>{language === "fr" ? <SignatureFr /> : <SignatureEn />}</a>
    </div>
  );
};
