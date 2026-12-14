import { serverTranslation } from "@i18n";
import Link from "next/link";
import { LanguageToggle } from "@clientComponents/globals";
import { LoginMenu } from "./components/client/LoginMenu";
import { FormsLink } from "./components/client/FormsLink";
import { SiteLogo } from "@serverComponents/icons";
import { ToastContainer } from "@formBuilder/components/shared/Toast";
import { SkipLink } from "@serverComponents/globals/SkipLink";
import { Footer } from "@serverComponents/globals/Footer";
import { GcPlatformMigrationPanel } from "./auth/login/components/client/GcPlatformMigrationPanel";
import { isProductionEnvironment } from "@lib/origin";
import { AppProviders } from "../AppProviders";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function Layout(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const params = await props.params;

  const { locale } = params;

  const { children } = props;

  const { t } = await serverTranslation("common", { lang: locale });

  const isProd = await isProductionEnvironment();
  const showMigrationPanel = !isProd;

  return (
    <AppProviders>
      <div className="bg-gray-soft flex min-h-full flex-col">
        <SkipLink />
        <header className="laptop:px-32 mb-4 bg-white px-16 py-6">
          <div className="flex justify-between">
            <div className="canada-flag">
              <Link href={t("fip.link")} aria-label={t("fip.text")}>
                <picture>
                  <img
                    src={`/img/sig-blk-${locale}.svg`}
                    alt={t("fip.text")}
                    className={"max-h-[40px]"}
                  />
                </picture>
              </Link>
            </div>
            <div className="inline-flex gap-4">
              <FormsLink />
              <LoginMenu />
              <LanguageToggle />
            </div>
          </div>
        </header>
        <div id="page-container" className="gc-authpages">
          <div className="account-wrapper mt-10 flex items-start justify-center gap-8">
            <GcPlatformMigrationPanel locale={locale} showPanel={showMigrationPanel} />

            <div
              className={`tablet:w-[768px] has-[#auth-panel]:tablet:w-[658px] laptop:w-[850px] rounded-2xl border-1 border-[#D1D5DB] bg-white p-10`}
            >
              <main id="content" tabIndex={-1}>
                <Link
                  className="mr-10 mb-6 inline-flex no-underline focus:bg-white"
                  href={`/${locale}/form-builder`}
                >
                  <span className="">
                    <SiteLogo title={t("title")} />
                  </span>
                  <span className="ml-3 inline-block text-[24px] leading-10 font-semibold text-[#1B00C2]">
                    {t("title", { ns: "common" })}
                  </span>
                </Link>
                {children}
                <ToastContainer autoClose={false} containerId="default" />
              </main>
            </div>
          </div>
        </div>
        <Footer displayFormBuilderFooter />
      </div>
    </AppProviders>
  );
}
