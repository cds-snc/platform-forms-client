import { serverTranslation } from "@i18n";
import { SiteLogo } from "@serverComponents/icons/SiteLogo";
import { FullPreview } from "./FullPreview";
import { PreviewLanguageDropdown } from "./PreviewLanguageDropdown";
import { PreviewEditLink } from "./PreviewEditLink";
import { type Language } from "@lib/types/form-builder-types";

export const instant = false;

export default async function FullPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; locale: string }>;
  searchParams: Promise<{ previewLanguage?: string | string[] }>;
}) {
  const [{ id, locale }, searchParamsValue] = await Promise.all([params, searchParams]);
  const previewLanguage: Language =
    searchParamsValue.previewLanguage === "en" || searchParamsValue.previewLanguage === "fr"
      ? searchParamsValue.previewLanguage
      : locale === "fr"
        ? "fr"
        : "en";
  const { t } = await serverTranslation("form-builder", { lang: locale });
  const gcFormsLabel = t("gcForms");
  const previewLabel = t("branding.preview");

  return (
    <div className="flex min-h-dvh w-full flex-col">
      <header className="sticky top-0 z-10 bg-white px-4 py-2">
        <div className="tablet:px-8 bg-gray-soft mx-auto flex h-16 w-full max-w-7xl items-center justify-between rounded-lg border border-gray-200 px-6">
          <div className="flex items-center gap-3">
            <SiteLogo title={gcFormsLabel} className="size-9" />
            <span className="font-bold">{gcFormsLabel}</span>
            <span className="text-gray-700">-</span>
            <PreviewLanguageDropdown
              previewLabel={previewLabel}
              ariaLabel={t("previewingIn")}
              language={previewLanguage}
              englishLabel={t("english")}
              frenchLabel={t("french")}
            />
          </div>
          <PreviewEditLink formId={id} locale={locale} label={t("edit")} />
        </div>
      </header>
      <FullPreview
        title={previewLabel}
        src={`/${previewLanguage}/id/${id}?frameSizing=content-height&draftPreview=true`}
      />
    </div>
  );
}
