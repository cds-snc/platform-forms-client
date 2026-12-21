import { Metadata } from "next";
import { serverTranslation } from "@i18n";
import { Insights } from "./Insights";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const { t } = await serverTranslation("form-builder", { lang: locale });

  return {
    title: `${t("insights.title")} — ${t("gcForms")}`,
  };
}

export default function Page() {
  return <Insights />;
}
