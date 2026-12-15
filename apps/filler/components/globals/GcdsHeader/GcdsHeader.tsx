import { Suspense } from "react";
import { LanguageToggle } from "./LanguageToggle";
import { BrandContainer } from "./BrandContainer";
import { Fip } from "./Fip";
import { type Language } from "@fillerI18n/settings";
import { SkipLink } from "../SkipLink";

export const GcdsHeader = ({
  language,
  showLanguageToggle = true,
  skipLink = true,
}: {
  language: Language;
  showLanguageToggle?: boolean;
  skipLink?: boolean;
}) => {
  return (
    <div className="gcds-header__container">
      <header className="gcds-header">
        {skipLink && <SkipLink language={language} />}
        <BrandContainer>
          <Fip language={language} />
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
