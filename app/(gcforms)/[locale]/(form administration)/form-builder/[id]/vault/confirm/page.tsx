import { Metadata } from "next";
import { serverTranslation } from "@i18n";

import { ConfirmResponses } from "./ConfirmResponses";
import { ApiClientGuard } from "../guards/ApiClientGuard";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const { locale } = params;

  const { t } = await serverTranslation("response-api", { lang: locale });
  return {
    title: `${t("section-title")} — ${t("processingPage.section-title")}`,
  };
}

export default async function Page(props: {
  children: React.ReactNode;
  params: Promise<{ locale: string; id: string }>;
}) {
  const params = await props.params;

  const { locale, id } = params;
  return (
    <div>
      <ApiClientGuard>
        <ConfirmResponses locale={locale} id={id} />
      </ApiClientGuard>
    </div>
  );
}
