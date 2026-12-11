import { serverTranslation } from "@i18n";
import { Metadata } from "next";
import { cn } from "@lib/utils";
import { Header } from "@clientComponents/globals/Header/Header";
import { Start } from "./Start";
import { SaveTemplateProvider } from "@lib/hooks/form-builder/useTemplateContext";
import { SkipLink } from "@serverComponents/globals/SkipLink";
import { Suspense } from "react";
import Link from "next/link";
import { CachedFooter } from "@serverComponents/globals/CachedFooter";
import { SiteLogo } from "@serverComponents/icons";
import { TemplateStoreProvider } from "@lib/store/useTemplateStore";
import { authorization } from "@root/lib/privileges";
import { io } from "next/cache";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const { t } = await serverTranslation(["common", "form-builder", "form-closed"], {
    lang: locale,
  });
  return {
    title: `${t("gcFormsStart")} — ${t("gcForms")}`,
  };
}

const HeaderWithAccountMenu = async () => {
  await io();
  const publishFormsEnabled = await authorization.hasPublishFormsPrivilege().catch(() => false);

  return (
    <Header
      className="mb-0"
      showAccountMenu
      accountMenuPublishingEnabled={publishFormsEnabled}
      skipLink={false}
    />
  );
};

const HeaderSkeleton = ({ locale, logoTitle }: { locale: string; logoTitle: string }) => (
  <header className="bg-gray-soft relative px-2 py-2">
    <div className="flex w-full items-center justify-between gap-4">
      <div className="flex min-w-0 items-center rounded-xl bg-white py-2 pr-4 pl-1">
        <Link
          href={`/${locale}/form-builder`}
          prefetch={false}
          id="logo"
          className="mr-7 text-3xl font-semibold text-black! no-underline focus:bg-white"
        >
          <div className="inline-block h-[45px] w-[46px] p-2">
            <SiteLogo title={logoTitle} />
          </div>
        </Link>
      </div>
      <div aria-hidden="true" className="ml-auto h-10 w-40 animate-pulse rounded-xl bg-white" />
    </div>
  </header>
);

export default async function StartPage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const { t } = await serverTranslation("common", { lang: locale });

  return (
    <TemplateStoreProvider {...{ locale }}>
      <SaveTemplateProvider>
        <div className="bg-gray-soft flex h-full flex-col">
          <SkipLink />
          <Suspense fallback={<HeaderSkeleton locale={locale} logoTitle={t("title")} />}>
            <HeaderWithAccountMenu />
          </Suspense>
          <div className="shrink-0 grow basis-auto">
            <div className="flex flex-row gap-10">
              <main id="content" className={cn("form-builder mt-5 mb-10 w-full")} tabIndex={-1}>
                <Start />
              </main>
            </div>
          </div>
          <CachedFooter displayFormBuilderFooter className="mt-0 lg:mt-0" language={locale} />
        </div>
      </SaveTemplateProvider>
    </TemplateStoreProvider>
  );
}
