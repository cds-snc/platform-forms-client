import React from "react";
import { serverTranslation } from "@fillerI18n";
import { cn } from "@fillerLib/utils";

import { Version } from "@fillerServerComponents/Version";

interface FooterProps {
  isSplashPage?: boolean;
  disableGcBranding?: boolean;
  displayFormBuilderFooter?: boolean;
  className?: string;
  language?: string;
}

const BulletPoint = () => {
  return <span className="px-3">&#x2022;</span>;
};

const FormBuilderLinks = async ({ language }: { language?: string }) => {
  const { t } = await serverTranslation("common", language ? { lang: language } : undefined);
  return (
    <span className="mr-10 inline-block">
      <a className="whitespace-nowrap" href={t("footer.about.link")} target="_blank">
        {t("footer.about.desc")}
      </a>
      <BulletPoint />
      <a className="whitespace-nowrap" href={t("footer.terms-of-use.link")}>
        {t("footer.terms-of-use.desc")}
      </a>
      <BulletPoint />
      <a className="whitespace-nowrap" href={t("footer.sla.link")}>
        {t("footer.sla.desc")}
      </a>
      <BulletPoint />
      <a href={t("footer.support.link")}>{t("footer.support.desc")}</a>
    </span>
  );
};

const DefaultLinks = async ({ language }: { language?: string }) => {
  const { t } = await serverTranslation("common", language ? { lang: language } : undefined);
  return (
    <a href={t("footer.terms-and-conditions.link")}>{t("footer.terms-and-conditions.desc")}</a>
  );
};

export const Footer = async ({
  isSplashPage = false,
  disableGcBranding,
  displayFormBuilderFooter = false,
  className = "",
  language,
}: FooterProps) => {
  const { t } = await serverTranslation("common", language ? { lang: language } : undefined);

  const isFormBuilder = displayFormBuilderFooter ? true : false;

  const versionNumber = (
    <Version isFormBuilder={isFormBuilder ? true : false} label={t("version")} />
  );

  return (
    <footer
      className={cn(
        "tablet:px-[4rem] laptop:px-32 mt-16 flex-none border-0 bg-gray-100 px-[1rem] py-0 lg:mt-10",
        className
      )}
      data-server="true"
      data-testid="footer"
    >
      <div className="flex flex-row items-center justify-between pt-10 pb-5 lg:flex-col lg:items-start lg:gap-4">
        <div>
          {!isFormBuilder && versionNumber}

          {!isSplashPage && (
            <>
              <nav
                aria-label={t("footer.ariaLabel")}
                className={cn(!isFormBuilder && "inline-block")}
              >
                {displayFormBuilderFooter ? (
                  <FormBuilderLinks language={language} />
                ) : (
                  <DefaultLinks language={language} />
                )}
              </nav>
            </>
          )}

          {isFormBuilder && versionNumber}
        </div>
        {!disableGcBranding && (
          <div className="min-w-[168px]">
            <picture>
              <img className="h-10 lg:h-8" alt={t("fip.text")} src="/img/wmms-blk.svg" />
            </picture>
          </div>
        )}
      </div>
    </footer>
  );
};
