import { getPublicTemplateByID } from "@lib/templates/queries/getPublicTemplateByID";
import { getFullTemplateByID } from "@lib/templates/queries/getFullTemplateByID";
import { mapTemplateToPublicFormRecord } from "@lib/templates/internal";
import { dateHasPast } from "@lib/utils";
import { getLocalizedProperty, LocalizedElementProperties, Language } from "@lib/utils";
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

const getFormRecord = async (formID: string, draftPreview: boolean) => {
  if (!draftPreview) return getPublicTemplateByID(formID);

  // Draft previews must bypass the published-form cache and read the authorized template directly.
  const formRecord = await getFullTemplateByID(formID);
  return formRecord ? mapTemplateToPublicFormRecord(formRecord) : null;
};

export async function generateMetadata(props0: {
  params: Promise<{ locale: Language; props: string[] }>;
  searchParams: Promise<{ draftPreview?: string | string[] }>;
}): Promise<Metadata> {
  const [params, searchParams] = await Promise.all([props0.params, props0.searchParams]);

  const { locale, props } = params;

  const formID = props[0];
  const step = props[1] ?? "";
  const publicForm = await getFormRecord(formID, searchParams.draftPreview === "true");
  if (!publicForm) return {};

  const { t } = await serverTranslation(["form-builder"], { lang: locale });

  // Update the browser title so AT users know they are on the confirmation page
  const title = `${step === "confirmation" ? t("confirmationPage") + ": " : ""}${
    publicForm.form[getLocalizedProperty(LocalizedElementProperties.TITLE, locale)]
  }`;

  return {
    title,
  };
}

export default async function Page(props0: {
  params: Promise<{ locale: Language; props: string[] }>;
  searchParams: Promise<{
    frameSizing?: string | string[];
    draftPreview?: string | string[];
  }>;
}) {
  const pathname = (await headers()).get("x-path") ?? "";
  const [params, searchParams] = await Promise.all([props0.params, props0.searchParams]);

  const { locale, props } = params;
  const hasResponsiveEmbeddedSizing = searchParams.frameSizing === "content-height";

  const formId = props[0];
  const step = props[1] ?? "";
  const isDraftPreview = searchParams.draftPreview === "true";
  const formRecord = await getFormRecord(formId, isDraftPreview);

  // Hide missing forms and keep ordinary form-filler requests limited to published forms.
  if (!formRecord || (!isDraftPreview && !formRecord.isPublished)) {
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
    <Footer className="mt-4" disableGcBranding={formRecord?.form.brand?.disableGcBranding} />
  );

  const hCaptchaEnabledSetting: boolean = await getAppSettingAsBoolean("hCaptchaEnabledSetting");

  return (
    <Suspense>
      {/* Add meta data to the page to not store in BFCache */}
      <meta httpEquiv="Cache-Control" content="no-store" />
      <FormDisplayLayout
        pathname={pathname}
        language={language}
        formRecord={formRecord}
        isPastClosingDate={isPastClosingDate}
        step={step}
        saveAndResume={saveAndResume}
        footer={footer}
        responsiveEmbeddedSizing={hasResponsiveEmbeddedSizing}
      >
        <GCFormsProvider formRecord={formRecord} hCaptchaEnabledSetting={hCaptchaEnabledSetting}>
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
