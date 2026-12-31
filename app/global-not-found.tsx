import { dir } from "i18next";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { I18nProvider } from "next-i18next/client";
import { ErrorPanel } from "@clientComponents/globals/ErrorPanel";
import { Footer } from "@serverComponents/globals/Footer";
import { SkipLink } from "@serverComponents/globals/SkipLink";
import { GcdsHeader } from "@serverComponents/globals/GcdsHeader/GcdsHeader";
import { serverTranslation } from "@i18n";
import { getResources } from "@i18n/server";
import { fallbackLng, languages } from "@i18n/settings";
import { languageParamSanitization } from "@i18n/utils";
import { fontVariables } from "./fonts";
import { Language } from "@lib/types/form-builder-types";
import "../styles/app.css";

// The document language must be resolved from the request before rendering <html>.
export const instant = false;

async function getLocale() {
  const language = (await headers()).get("x-i18next-current-language") ?? undefined;
  return languageParamSanitization(language);
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const { t } = await serverTranslation("error", { lang: locale });
  return { title: t("404.title") };
}

export default async function GlobalNotFound() {
  const locale = await getLocale();
  const { t, i18n } = await serverTranslation(["common", "error"], { lang: locale });
  const resources = getResources(i18n, ["common", "error"], languages);

  return (
    <html lang={locale} dir={dir(locale)} className={fontVariables}>
      <body className="has-[.bkd-soft]:bg-gray-soft">
        <I18nProvider
          language={locale}
          resources={resources}
          supportedLngs={languages}
          defaultNS="common"
          fallbackLng={fallbackLng}
        >
          <div className="flex h-full flex-col">
            <SkipLink language={locale} />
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
            <Footer language={locale} />
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
