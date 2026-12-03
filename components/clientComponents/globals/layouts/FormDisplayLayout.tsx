"use client";

import { PublicFormRecord } from "@lib/types";
import { DateModified } from "../DateModified";
import { cn } from "@lib/utils";
import { type JSX, useEffect } from "react";
import { SkipLink } from "../SkipLink";
import { GcdsHeader } from "@serverComponents/globals/GcdsHeader/GcdsHeader";
import { BrandHeader } from "@serverComponents/globals/GcdsHeader/BrandHeader";
import { type Language } from "@lib/types/form-builder-types";

interface FormDisplayLayoutProps extends React.PropsWithChildren {
  formRecord: PublicFormRecord;
  footer?: JSX.Element;
  language: Language;
  pathname?: string;
  isPastClosingDate?: boolean;
  step?: string;
  saveAndResume?: boolean;
  responsiveEmbeddedSizing?: boolean;
}

const FormDisplayHeader = ({
  formRecord,
  language,
  pathname,
  showLanguageToggle,
}: {
  formRecord: PublicFormRecord;
  language: Language;
  pathname: string;
  showLanguageToggle: boolean;
}) => {
  const brand = formRecord?.form ? formRecord.form.brand : null;
  const hasCustom = brand?.logoEn && brand?.logoFr;

  if (!hasCustom) {
    return (
      <GcdsHeader
        pathname={pathname}
        language={language}
        showLanguageToggle={showLanguageToggle}
        skipLink={false}
      />
    );
  }

  return (
    <BrandHeader
      brand={brand}
      pathname={pathname}
      language={language}
      showLanguageToggle={showLanguageToggle}
      skipLink={false}
    />
  );
};

const FormDisplayLayout = ({
  children,
  formRecord,
  footer,
  language,
  pathname = "",
  isPastClosingDate = false,
  step = "",
  saveAndResume = false,
  responsiveEmbeddedSizing = false,
}: FormDisplayLayoutProps) => {
  useEffect(() => {
    if (!responsiveEmbeddedSizing || window.parent === window) return;

    document.documentElement.classList.add("responsive-embedded-sizing");

    return () => {
      document.documentElement.classList.remove("responsive-embedded-sizing");
    };
  }, [responsiveEmbeddedSizing]);

  return (
    <>
      <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
      <meta charSet="utf-8" />
      <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon" sizes="32x32" />
      <div className={cn("flex flex-col", responsiveEmbeddedSizing ? "h-auto" : "h-full")}>
        <SkipLink />
        <FormDisplayHeader
          language={language}
          formRecord={formRecord}
          pathname={pathname}
          showLanguageToggle={!responsiveEmbeddedSizing}
        />
        <div
          className={cn(
            "gc-formview",
            "shrink-0 basis-auto py-0",
            !responsiveEmbeddedSizing && "grow",
            "container-xl tablet:px-[var(--gcds-spacing-600)] laptop:px-0 mx-auto px-[var(--gcds-spacing-225)]"
          )}
        >
          <main
            id="content"
            className={responsiveEmbeddedSizing ? "h-auto" : "h-full"}
            tabIndex={-1}
          >
            {children}
            <DateModified
              updatedAt={formRecord.updatedAt}
              isPastClosingDate={isPastClosingDate}
              step={step}
              saveAndResume={saveAndResume}
            />
          </main>
        </div>
        {footer}
      </div>
    </>
  );
};

export default FormDisplayLayout;
