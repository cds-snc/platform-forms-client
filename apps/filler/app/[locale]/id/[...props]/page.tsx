import { getPublicTemplateByID } from "@lib/templates/queries/getPublicTemplateByID";
import { dateHasPast } from "@lib/utils";
import {
  getLocalizedProperty,
  LocalizedElementProperties,
  Language,
} from "@lib/utils";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import FormDisplayLayout from "@clientComponents/globals/layouts/FormDisplayLayout";
import { GCFormsProvider } from "@lib/hooks/useGCFormContext";
import { PageContent } from "./pageContent";
import { serverTranslation } from "@i18n";
import { headers } from "next/headers";
import { Footer } from "@serverComponents/globals/Footer";
import { Suspense } from "react";
import { getAppSettingAsBoolean } from "@lib/appSettings";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(props0: {
  params: Promise<{ locale: Language; props: string[] }>;
}): Promise<Metadata> {
  const params = await props0.params;

  const { locale, props } = params;

  const formID = props[0];
  if (!formID) return {};

  const step = props[1] ?? "";
  const publicForm = await getPublicTemplateByID(formID);
  if (!publicForm) return {};

  const { t } = await serverTranslation(["form-builder"], { lang: locale });

  // Update the browser title so AT users know they are on the confirmation page
  const title = `${step === "confirmation" ? t("confirmationPage") + ": " : ""}${
    publicForm.form[
      getLocalizedProperty(LocalizedElementProperties.TITLE, locale)
    ]
  }`;

  return {
    title,
  };
}

export default async function Page(props0: {
  params: Promise<{ locale: Language; props: string[] }>;
}) {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-path") ?? "";
  const cryptoKey = requestHeaders.get("x-crypto-key");
  const params = await props0.params;

  const { locale, props } = params;

  const formId = props[0];
  if (!formId) notFound();

  const step = props[1] ?? "";
  const formRecord = await getPublicTemplateByID(formId);

  // Redirect if form doesn't exist and only retrieve published forms
  if (!formRecord || !formRecord?.isPublished) {
    notFound();
  }

  // undefined will throw a serialization error in which case delete the key as it's uneeded
  if (typeof formRecord.closingDate === "undefined") {
    delete formRecord.closingDate;
  }

  const language = locale as "en" | "fr";
  const formTitle = formRecord.form[
    getLocalizedProperty(LocalizedElementProperties.TITLE, language)
  ] as string;

  let isPastClosingDate = false;
  if (formRecord.closingDate) {
    isPastClosingDate = dateHasPast(Date.parse(formRecord.closingDate));
  }

  const saveAndResume = formRecord?.saveAndResume || false;

  const footer = (
    <Footer
      className="mt-4"
      disableGcBranding={formRecord?.form.brand?.disableGcBranding}
    />
  );

  const hCaptchaEnabledSetting: boolean = await getAppSettingAsBoolean(
    "hCaptchaEnabledSetting",
  );

  return (
    <Suspense>
      {/* Add meta data to the page to not store in BFCache */}
      <meta httpEquiv="Cache-Control" content="no-store" />
      {cryptoKey && <meta name="crypto-key" content={cryptoKey} />}
      <FormDisplayLayout
        pathname={pathname}
        language={language}
        formRecord={formRecord}
        isPastClosingDate={isPastClosingDate}
        step={step}
        saveAndResume={saveAndResume}
        footer={footer}
      >
        <GCFormsProvider
          formRecord={formRecord}
          hCaptchaEnabledSetting={hCaptchaEnabledSetting}
        >
          <PageContent
            formRecord={formRecord}
            language={language}
            formTitle={formTitle}
            isPastClosingDate={isPastClosingDate}
            step={step}
            formId={formId}
            saveAndResume={saveAndResume}
          />
        </GCFormsProvider>
      </FormDisplayLayout>
    </Suspense>
  );
}
