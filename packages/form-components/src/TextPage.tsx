"use client";

import { useEffect, useRef } from "react";
import { RichText } from "./RichText/RichText";
import type { Language, PublicFormRecord } from "./types";
import { getLocalizedProperty } from "./utils";
import { useTranslation } from "./i18n";

const getSafeUrl = (value: string) => {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? value.trim() : null;
  } catch {
    return null;
  }
};

export interface TextPageProps {
  formRecord: PublicFormRecord;
  language?: Language;
  saveResponse?: React.ReactNode;
}

export function TextPage({ formRecord, language: requestedLanguage, saveResponse }: TextPageProps) {
  const { t, i18n } = useTranslation("confirmation");
  const language = requestedLanguage ?? (i18n.language.startsWith("fr") ? "fr" : "en");
  const heading = useRef<HTMLHeadingElement>(null);
  const confirmation = formRecord.form.confirmation;
  const pageText = confirmation?.[getLocalizedProperty("description", language)] ?? "";
  const referrerUrl = confirmation?.[getLocalizedProperty("referrerUrl", language)] ?? "";
  const backUrl = referrerUrl ? getSafeUrl(referrerUrl) : null;

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        {t("title", { lng: language })}
      </h1>
      {pageText ? (
        <RichText className="confirmation">{pageText}</RichText>
      ) : (
        <>
          <p>{t("body", { lng: language })}</p>
          {backUrl && <a href={backUrl}>{t("backLink", { lng: language })}</a>}
        </>
      )}
      {saveResponse}
    </>
  );
}
