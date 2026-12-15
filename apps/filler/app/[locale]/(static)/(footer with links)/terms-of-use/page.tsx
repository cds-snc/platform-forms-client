import React from "react";
import { RichText } from "@fillerClientComponents/RichText/RichText";
import { serverTranslation } from "@fillerI18n";
import { Metadata } from "next";
import { cacheLife } from "next/cache";
import frContent from "@fillerContent/fr/terms-of-use.md";
import enContent from "@fillerContent/en/terms-of-use.md";

interface TermsOfUseProps {
  params: Promise<{
    locale: string;
  }>;
}
export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const { t } = await serverTranslation(["terms"], { lang: locale });
  return {
    title: t("terms-of-use.title"),
  };
}

async function getTermsContent(locale: string) {
  "use cache";
  cacheLife("max");
  return locale === "fr" ? frContent : enContent;
}

const TermsOfUse = async (props: TermsOfUseProps) => {
  const params = await props.params;

  const { locale } = params;

  return <RichText>{await getTermsContent(locale)}</RichText>;
};

export default TermsOfUse;
