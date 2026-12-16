"use client";

import { useEffect, useRef } from "react";
import { RichText } from "./RichText/RichText";
import type { Language, PublicFormRecord } from "./types";
import { getLocalizedProperty } from "./utils";
import { useTranslation } from "./i18n";

export interface ClosedPageProps {
  formRecord: PublicFormRecord;
  language: Language;
  homeHref?: string;
}

export function ClosedPage({ formRecord, language, homeHref }: ClosedPageProps) {
  const { t } = useTranslation("form-closed");
  const heading = useRef<HTMLHeadingElement>(null);
  const { form, closedDetails } = formRecord;
  const localizedDescription = getLocalizedProperty("description", language);
  const customMessage =
    form.closedMessage?.[localizedDescription] ??
    closedDetails?.[getLocalizedProperty("message", language)] ??
    "";
  const formName = form[getLocalizedProperty("title", language)];
  const fallbackHome = form.brand?.[getLocalizedProperty("url", language)];

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div className="mx-2 mb-36">
      <div className="border-blue-dark bg-gray-soft mb-10 rounded-md border-1 p-10">
        <h1 ref={heading} tabIndex={-1}>
          {t("title", { lng: language })}
        </h1>
        {customMessage ? (
          <RichText>{customMessage}</RichText>
        ) : (
          <p>
            {t("body1", { lng: language })} {formName}
            {t("body2", { lng: language })}
          </p>
        )}
      </div>
      <a href={homeHref ?? fallbackHome ?? "https://canada.ca"}>
        {t("backButton", { lng: language })}
      </a>
    </div>
  );
}
