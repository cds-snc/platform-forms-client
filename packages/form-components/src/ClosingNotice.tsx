"use client";

import type { Language } from "./types";
import { useTranslation } from "./i18n";

export interface ClosingNoticeProps {
  closingDate?: string | Date;
  language: Language;
  timeZone?: string;
  now?: Date;
}

export function ClosingNotice({
  closingDate,
  language,
  timeZone = "America/New_York",
  now = new Date(),
}: ClosingNoticeProps) {
  const { t } = useTranslation("common");
  if (!closingDate) return null;

  const date = closingDate instanceof Date ? closingDate : new Date(closingDate);
  if (Number.isNaN(date.getTime()) || date <= now) return null;

  const parts = new Intl.DateTimeFormat(language === "fr" ? "fr-CA" : "en-CA", {
    timeZone,
    year: "numeric",
    month: "long",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return (
    <div className="border-gcds-blue-750 mb-6 w-3/5 border-l-8 pl-4">
      <div className="text-gcds-blue-750 mb-4 font-bold">
        {t("closingNotice.title", { lng: language })}
      </div>
      <p className="pb-2">
        {t("closingNotice.text1", { lng: language })} <br />
        <span className="font-bold">
          {t("closingNotice.text2", {
            lng: language,
            month: values.month,
            day: values.day,
            year: values.year,
            hour: values.hour,
            minute: values.minute,
          })}
        </span>
      </p>
    </div>
  );
}
