import { Suspense } from "react";
import { LanguageToggle } from "./LanguageToggle";
import { BrandContainer } from "./BrandContainer";
import { Fip } from "./Fip";
import { type Language } from "@fillerI18n/settings";
import { SkipLink } from "../SkipLink";
import type { BrandProperties } from "@gcforms/types";
import Image from "next/image";

export const GcdsHeader = ({
  language,
  showLanguageToggle = true,
  skipLink = true,
  brand,
}: {
  language: Language;
  showLanguageToggle?: boolean;
  skipLink?: boolean;
  brand?: BrandProperties | null;
}) => {
  const logo = brand?.[language === "fr" ? "logoFr" : "logoEn"];
  const logoTitle =
    brand?.[language === "fr" ? "logoTitleFr" : "logoTitleEn"] ??
    (language === "fr"
      ? "Symbole du gouvernement du Canada"
      : "Symbol of the Government of Canada");
  const logoUrl =
    brand?.[language === "fr" ? "urlFr" : "urlEn"] ??
    (language === "fr"
      ? "https://www.canada.ca/fr.html"
      : "https://www.canada.ca/en.html");

  return (
    <div className="gcds-header__container">
      <header className="gcds-header">
        {skipLink && <SkipLink language={language} />}
        <BrandContainer>
          {logo ? (
            <a
              href={logoUrl}
              aria-label={logoTitle}
              className="block max-w-full"
            >
              <Image
                src={logo}
                alt={logoTitle}
                width={600}
                height={80}
                unoptimized
                className="block h-auto max-h-20 max-w-[min(600px,100%)]"
              />
            </a>
          ) : (
            <Fip language={language} />
          )}
          {showLanguageToggle && (
            <Suspense>
              <LanguageToggle language={language} />
            </Suspense>
          )}
        </BrandContainer>
      </header>
    </div>
  );
};
