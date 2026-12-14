import { dir } from "i18next";
import type { Metadata } from "next";
import { ErrorPanel } from "@clientComponents/globals/ErrorPanel";
import { Footer } from "@serverComponents/globals/Footer";
import { SkipLink } from "@serverComponents/globals/SkipLink";
import { GcdsHeader } from "@serverComponents/globals/GcdsHeader/GcdsHeader";
import { serverTranslation } from "@i18n";
import { getResources } from "@i18n/server";
import { I18nProvider } from "next-i18next/client";
import { fallbackLng, languages } from "@i18n/settings";
import { fontVariables } from "./fonts";
import "../styles/app.css";
import { Language } from "@lib/types/form-builder-types";

export const metadata: Metadata = {
  title: "Not Found",
};

export default async function GlobalNotFound() {
  const { t, i18n } = await serverTranslation(["common", "error"], { lang: fallbackLng });
  const locale = i18n.language;
  const resources = getResources(i18n, ["common", "error"], languages);

  return (
    <html lang={locale} dir={dir(locale)} className={fontVariables}>
      <body className="has-[.bkd-soft]:bg-gray-soft">
        <I18nProvider
          language={locale}
          resources={resources}
          supportedLngs={languages}
          defaultNS="common"
        >
          <div className="flex h-full flex-col">
            <SkipLink language={fallbackLng} />
            <GcdsHeader
              pathname=""
              showLanguageToggle={false}
              language={locale as Language}
              skipLink={false}
            />
            <div id="page-container">
              <main id="content" tabIndex={-1}>
                <div className="mt-10">
                  <ErrorPanel headingTag="h1" title={t("404.title", { ns: "error" })}>
                    <p>{t("404.body", { ns: "error" })}</p>
                  </ErrorPanel>
                </div>
              </main>
            </div>
            <Footer language={fallbackLng} />
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
