import { dir } from "i18next";
import type { Metadata } from "next";
import { serverTranslation } from "@fillerI18n";
import { fallbackLng, languages } from "@fillerI18n/settings";
import { Footer } from "@root/components/globals/Footer";
import { GcdsHeader } from "@root/components/globals/GcdsHeader/GcdsHeader";
import { NotFoundContent } from "@root/components/globals/NotFoundContent";
import { fontVariables } from "./fonts";
import "./globals.css";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await serverTranslation("error");
  return { title: t("404.title") };
}

export default async function GlobalNotFound() {
  const { lng } = await serverTranslation("error");
  const locale = languages.find((language) => language === lng) ?? fallbackLng;

  return (
    <html lang={locale} dir={dir(locale)} className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <div className="not-found-page flex min-h-screen flex-col bg-white">
          <GcdsHeader language={locale} showLanguageToggle={false} />
          <div id="page-container">
            <main id="content" tabIndex={-1}>
              <NotFoundContent />
            </main>
          </div>
          <Footer language={locale} />
        </div>
      </body>
    </html>
  );
}
