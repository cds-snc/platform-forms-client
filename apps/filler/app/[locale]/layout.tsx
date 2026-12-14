import { dir } from "i18next";
import { I18nProvider } from "@i18n/client";
import { fallbackLng, languages, defaultNS } from "@fillerI18n/settings";
import { translationNamespaces } from "@fillerI18n/config";
import {
  generateI18nStaticParams,
  getResources,
  getT,
} from "@fillerI18n/server";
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
  const locale =
    languages.find((language) => language === requestedLocale) ?? fallbackLng;
  const { i18n } = await getT(translationNamespaces, { lng: locale });
  const resources = getResources(i18n, translationNamespaces, [
    locale,
    fallbackLng,
  ]);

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
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
