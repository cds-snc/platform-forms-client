import React from "react";
import { RichText } from "@fillerClientComponents/RichText/RichText";
import { serverTranslation } from "@fillerI18n";
import { Metadata } from "next";
import { cacheLife } from "next/cache";
import frContent from "@fillerContent/fr/sla.md";
import enContent from "@fillerContent/en/sla.md";

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const { t } = await serverTranslation(["sla"], { lang: locale });
  return {
    title: t("title"),
  };
}

async function getContent(locale: string) {
  "use cache";
  cacheLife("max");
  return locale === "fr" ? frContent : enContent;
}

const SLA = async (props: { params: Promise<{ locale: string }> }) => {
  const params = await props.params;

  const { locale } = params;

  return (
    <RichText className="tablet:w-[90%] laptop:w-[70%] w-full">{await getContent(locale)}</RichText>
  );
};

export default SLA;
