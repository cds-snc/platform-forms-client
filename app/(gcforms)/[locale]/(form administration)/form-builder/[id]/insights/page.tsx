import { Metadata } from "next";
import { serverTranslation } from "@i18n";
import { Insights } from "./Insights";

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
