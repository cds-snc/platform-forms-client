"use client";

import { type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { type Language } from "@lib/types/form-builder-types";
import { ChevronDown } from "@serverComponents/icons";

export const PreviewLanguageDropdown = ({
  previewLabel,
  ariaLabel,
  language,
  englishLabel,
  frenchLabel,
}: {
  previewLabel: string;
  ariaLabel: string;
  language: Language;
  englishLabel: string;
  frenchLabel: string;
}) => {
  const router = useRouter();

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const url = new URL(window.location.href);
    url.searchParams.set("previewLanguage", event.currentTarget.value);
    router.replace(`${url.pathname}${url.search}`, { scroll: false });
  };

  return (
    <label className="text-gray-700">
      <span className="sr-only">{ariaLabel}</span>
      <div className="relative inline-block">
        <select
          aria-label={ariaLabel}
          className="border-gcds-blue-800 bg-gcds-blue-muted text-white-default appearance-none rounded-md border-2 py-1 pr-9 pl-2 text-sm"
          value={language}
          onChange={handleChange}
        >
          <option value="en">
            {previewLabel} {englishLabel}
          </option>
          <option value="fr">
            {previewLabel} {frenchLabel}
          </option>
        </select>
        <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2">
          <ChevronDown className="size-4 fill-white" />
        </span>
      </div>
    </label>
  );
};
