import type { Metadata } from "next";
import { serverTranslation } from "@fillerI18n";
import { NotFoundContent } from "@root/components/globals/NotFoundContent";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await serverTranslation("error", { lang: locale });
  return { title: t("404.title") };
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  return <NotFoundContent language={locale} />;
}
