import { dir } from "i18next";
import { Viewport } from "next";
import { cookies } from "next/headers";
import { Footer } from "@serverComponents/globals/Footer";
import { SkipLink } from "@serverComponents/globals/SkipLink";
import type { Metadata } from "next";
import { I18nProvider } from "next-i18next/client";
import { ClientContexts } from "@clientComponents/globals/ClientContexts";
import { auth } from "@lib/auth/nextAuth";
import "react-app-polyfill/stable";
import "../../styles/app.css";
import { fontVariables } from "@root/app/fonts";
import ServiceWorker from "@clientComponents/globals/ServiceWorker";
import { Suspense } from "react";
import { RequestScripts } from "@serverComponents/globals/RequestScripts";
import { getResources, getT } from "@i18n/server";
import { fallbackLng, languages } from "@i18n/settings";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata: Metadata = {
  title: "GC Forms - Formulaires GC",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const NoIndexMetaTag =
  process.env.APP_ENV === "test" || process.env.INDEX_SITE === "true" ? null : (
    <>
      <meta name="msvalidate.01" content="90CA81AA34C5B1B1F53A42906A93992A" />
      <meta name="robots" content="noindex,nofollow" />
    </>
  );

export default async function Layout({ children }: { children: React.ReactNode }) {
  const requestedLocale = (await cookies()).get("i18next")?.value;
  const locale = languages.find((language) => language === requestedLocale) ?? fallbackLng;
  const session = await auth();
  const { i18n } = await getT("common", { lng: locale });
  const resources = getResources(i18n, ["common"], languages);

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
          {process.env.NODE_ENV === "production" || process.env.APP_UPDATER === "true" ? (
            <ServiceWorker />
          ) : null}
          <ClientContexts session={session}>
            <div className="flex h-full flex-col">
              <SkipLink />
              {children}
              <Footer isSplashPage={true} />
            </div>
          </ClientContexts>
          <Suspense fallback={null}>
            <RequestScripts />
          </Suspense>
        </I18nProvider>
      </body>
    </html>
  );
}
