"use client";

import { useEffect, useRef } from "react";
import type { Language } from "@fillerI18n/settings";

export function NotFoundPanel({
  title,
  message,
  homeText,
  supportText,
  language,
}: {
  title: string;
  message: string;
  homeText: string;
  supportText: string;
  language: Language;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="not-found-panel-container">
      <div className="not-found-panel">
        <h1 ref={headingRef} tabIndex={-1}>{title}</h1>
        <div className="mb-10"><p>{message}</p></div>
        <div className="laptop:flex">
          <a
            className="not-found-button not-found-button-primary mr-3 mb-2"
            href={`https://articles.alpha.canada.ca/forms-formulaires/${language === "fr" ? "fr/" : ""}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" height="24" width="24" className="mr-2 inline-block fill-white" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d="m7.825 13 5.6 5.6L12 20l-8-8 8-8 1.425 1.4-5.6 5.6H20v2H7.825Z" />
            </svg>
            {homeText}
          </a>
          <a className="not-found-button not-found-button-secondary mb-2" href={`/${language}/support`}>
            {supportText}
          </a>
        </div>
      </div>
    </div>
  );
}
