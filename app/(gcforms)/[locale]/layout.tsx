import { dir } from "i18next";
import { Suspense } from "react";
import { Viewport } from "next";
import { I18nProvider } from "next-i18next/client";
import "react-app-polyfill/stable";
import "../../../styles/app.css";
import { fontVariables } from "@root/app/fonts";
import ServiceWorker from "@clientComponents/globals/ServiceWorker";
import { ReactHydrationCheck } from "@clientComponents/globals";
import { RequestScripts } from "@serverComponents/globals/RequestScripts";
import { fallbackLng, languages } from "@i18n/settings";
import { translationNamespaces } from "@i18n/config";
import { generateI18nStaticParams, getResources, getT } from "@i18n/server";
import { AppUpdateProvider } from "@lib/hooks/useAppUpdate";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const NoIndexMetaTag =
  process.env.INDEX_SITE === "true" ? null : (
    <>
      <meta name="msvalidate.01" content="90CA81AA34C5B1B1F53A42906A93992A" />
      <meta name="robots" content="noindex,nofollow" />
    </>
  );

export function generateStaticParams() {
  return generateI18nStaticParams<"locale">();
}

export default async function LocaleRootLayout(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: requestedLocale } = await props.params;
  const locale = languages.find((language) => language === requestedLocale) ?? fallbackLng;
  const { i18n } = await getT(translationNamespaces, { lng: locale });
  const resources = getResources(i18n, translationNamespaces, languages);

  return (
    <html lang={locale} dir={dir(locale)} className={fontVariables}>
      <head>
        <meta charSet="utf-8" />
        <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon" sizes="32x32" />
        {NoIndexMetaTag}
      </head>
      <body className="has-[.bkd-soft]:bg-gray-soft">
        <I18nProvider
          language={locale}
          resources={resources}
          supportedLngs={languages}
          defaultNS="common"
          fallbackLng={fallbackLng}
          i18nextOptions={{ react: { useSuspense: false } }}
        >
          <ReactHydrationCheck />
          {process.env.NODE_ENV === "production" || process.env.APP_UPDATER === "true" ? (
            <ServiceWorker />
          ) : null}
          <AppUpdateProvider>{props.children}</AppUpdateProvider>
          <Suspense fallback={null}>
            <RequestScripts />
          </Suspense>
        </I18nProvider>
      </body>
    </html>
  );
}
