import { dir } from "i18next";
import { I18nProvider } from "next-i18next/client";
import { GcdsHeader } from "@/components/globals/GcdsHeader/GcdsHeader";
import { Footer } from "@/components/globals/Footer";
import { fallbackLng, languages, defaultNS } from "@i18n/settings";
import { translationNamespaces } from "@i18n/config";
import { generateI18nStaticParams, getResources, getT } from "@i18n/server";
import { fontVariables } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return generateI18nStaticParams<"locale">();
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale: requestedLocale } = await params;
  const locale = languages.find((language) => language === requestedLocale) ?? fallbackLng;
  const { i18n } = await getT(translationNamespaces, { lng: locale });
  const resources = getResources(i18n, translationNamespaces, [locale, fallbackLng]);

  return (
    <html
      lang={locale}
      dir={dir(locale)}
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <I18nProvider
          language={locale}
          resources={resources}
          supportedLngs={languages}
          defaultNS={defaultNS}
          fallbackLng={fallbackLng}
          i18nextOptions={{ react: { useSuspense: true } }}
        >
          <div className="gcds-page flex min-h-screen flex-col bg-white">
            <GcdsHeader language={locale} />
            <div id="page-container" className="flex-1">
              <main id="content" tabIndex={-1}>{children}</main>
            </div>
            <Footer language={locale} displayFormBuilderFooter />
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
