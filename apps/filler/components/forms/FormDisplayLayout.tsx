import type { Language, PublicFormRecord } from "@gcforms/types";
import type { ReactNode } from "react";
import { GcdsHeader } from "@fillerServerComponents/GcdsHeader/GcdsHeader";
import { cn } from "@fillerLib/utils";
import { SkipLink } from "@fillerServerComponents/SkipLink";

export function FormDisplayLayout({
  children,
  formRecord,
  footer,
  language,
  isPastClosingDate = false,
  step = "",
  saveAndResume = false,
}: {
  children: ReactNode;
  formRecord: PublicFormRecord;
  footer?: ReactNode;
  language: Language;
  isPastClosingDate?: boolean;
  step?: string;
  saveAndResume?: boolean;
}) {
  const showDateModified =
    Boolean(formRecord.updatedAt) &&
    !isPastClosingDate &&
    step !== "confirmation" &&
    !(saveAndResume && step === "resume");

  return (
    <>
      <meta
        name="viewport"
        content="width=device-width, initial-scale=1, shrink-to-fit=no"
      />
      <div className="flex h-full flex-col">
        <SkipLink language={language} />
        <GcdsHeader
          language={language}
          skipLink={false}
          brand={formRecord.form.brand}
        />
        <div
          className={cn(
            "gc-formview container-xl tablet:px-[var(--gcds-spacing-600)] laptop:px-0 mx-auto px-[var(--gcds-spacing-225)]",
            "shrink-0 grow basis-auto py-0",
          )}
        >
          <main id="content" className="h-full" tabIndex={-1}>
            {children}
            {showDateModified && (
              <div className="gc-date-modified mt-10" id="date-modified">
                {language === "fr" ? "Date de modification" : "Date modified"}:{" "}
                {new Date(String(formRecord.updatedAt))
                  .toISOString()
                  .slice(0, 10)}
              </div>
            )}
          </main>
        </div>
        {footer}
      </div>
    </>
  );
}
