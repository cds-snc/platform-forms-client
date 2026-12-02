import type { Metadata } from "next";
import { serverTranslation } from "@i18n";
import { Footer } from "@serverComponents/globals/Footer";
import { SkipLink } from "@serverComponents/globals/SkipLink";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t: tEn } = await serverTranslation("common", { lang: "en" });
  const { t: tFr } = await serverTranslation("common", { lang: "fr" });
  return {
    title: `${tEn("title")} - ${tFr("title")}`,
  };
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <SkipLink />
      {children}
      <Footer isSplashPage={true} />
    </div>
  );
}
