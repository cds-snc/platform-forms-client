import { serverTranslation } from "@fillerI18n";
import { fallbackLng, languages } from "@fillerI18n/settings";
import { NotFoundPanel } from "./NotFoundPanel";

export async function NotFoundContent({ language: requestedLanguage }: { language?: string } = {}) {
  const { t, lng } = await serverTranslation(
    "error",
    requestedLanguage ? { lang: requestedLanguage } : undefined
  );
  const language = languages.find((item) => item === lng) ?? fallbackLng;
  const { t: common } = await serverTranslation("common", { lang: language });

  return (
    <div className="mt-10">
      <NotFoundPanel
        title={t("404.title")}
        message={t("404.body")}
        homeText={common("errorPanel.cta.home")}
        supportText={common("errorPanel.cta.support")}
        language={language}
      />
    </div>
  );
}
