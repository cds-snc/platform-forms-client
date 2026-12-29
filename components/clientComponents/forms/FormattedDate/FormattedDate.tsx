"use client";
import { InputFieldProps } from "@lib/types";
import { useField } from "formik";
import React, { useEffect, useState } from "react";
import { Description } from "../Description/Description";
import { useTranslation } from "@i18n/client";
import { DateFormat, DateObject, DatePart } from "./types";
import { isValidDateFormat } from "./utils";
import { ErrorMessage } from "@clientComponents/forms";
import { cn, safeJSONParse } from "@lib/utils";
import { logMessage } from "@lib/logger";
import { getDescribedByIds, getErrorMessageId } from "@lib/a11yHelpers";

interface FormattedDateProps extends InputFieldProps {
  dateFormat?: DateFormat;
  monthSelector?: "numeric" | "select";
  defaultDate?: string | null;
  autocomplete?: string;
  description?: string;
}

export const FormattedDate = (props: FormattedDateProps): React.ReactElement => {
  const {
    id,
    name,
    label,
    description,
    required,
    dateFormat: initialDateFormat = "YYYY-MM-DD",
    monthSelector = "numeric",
    autocomplete = false,
    lang,
  } = props;

  const [field, meta, helpers] = useField(props);
  const [dateObject, setDateObject] = useState<DateObject | null>(
    field.value ? safeJSONParse(field.value) || null : null
  );
  const { t } = useTranslation(["common", "form-builder"], { lng: lang });

  let dateFormat = initialDateFormat;

  if (!isValidDateFormat(dateFormat)) {
    logMessage.info(`Invalid date format: ${dateFormat}`);
    dateFormat = "YYYY-MM-DD";
  }

  // Create an array of date parts in the order they should be displayed
  const dateParts = dateFormat.split("-").map((part) => {
    switch (part) {
      case "YYYY":
        return DatePart.YYYY;
      case "MM":
        return DatePart.MM;
      case "DD":
        return DatePart.DD;
      default:
        return;
    }
  });

  // Update the field value when the date object changes
  useEffect(() => {
    if (dateObject) {
      // Keep JSON keys in a consistent order. The display format is still customizable.
      helpers.setValue(
        JSON.stringify({ YYYY: dateObject.YYYY, MM: dateObject.MM, DD: dateObject.DD })
      );
    } else {
      helpers.setValue("");
    }
  }, [dateObject, helpers]);

  const unsetDate = () => setDateObject(null);

  const errorMessageId = getErrorMessageId(id);
  const fieldsetDescribedByIds = getDescribedByIds(
    meta.error ? errorMessageId : undefined,
    description ? `desc-${id}` : undefined
  );

  const setSelectedYear = (year: string) =>
    setDateObject((prev) => {
      const newObj = { ...prev };
      if (year === "") {
        delete newObj.YYYY;
        if (!newObj.MM && !newObj.DD) {
          unsetDate();
        }
      } else {
        newObj.YYYY = Number(year);
      }
      return newObj as DateObject;
    });

  const setSelectedMonth = (month: string) =>
    setDateObject((prev) => {
      const newObj = { ...prev };
      if (month === "") {
        delete newObj.MM;
        if (!newObj.YYYY && !newObj.DD) {
          unsetDate();
        }
      } else {
        newObj.MM = Number(month);
      }
      return newObj as DateObject;
    });

  const setSelectedDay = (day: string) =>
    setDateObject((prev) => {
      const newObj = { ...prev };
      if (day === "") {
        if (!newObj.YYYY && !newObj.MM) {
          unsetDate();
        }
        delete newObj.DD;
      } else {
        newObj.DD = Number(day);
      }
      return newObj as DateObject;
    });

  return (
    <fieldset
      aria-roledescription={t("formattedDate.roleDescription")}
      aria-labelledby={`label-${id}`}
      aria-describedby={fieldsetDescribedByIds}
      data-testid="formattedDate"
      id={id}
      tabIndex={-1}
    >
      <legend className={cn("gcds-label", required && "required")} id={`label-${id}`}>
        {label}
        {required && (
          <span data-testid="required" className="label--required" aria-hidden>
            {" "}
            ({t("required")})
          </span>
        )}
      </legend>

      {description && <Description id={id}>{description}</Description>}
      {meta.error && <ErrorMessage id={errorMessageId}>{meta.error}</ErrorMessage>}

      <div className="flex flex-wrap items-start gap-2" data-testid="formattedDate-parts">
        <input type="hidden" {...field} value={field.value || ""} />
        {dateParts.map((part) => {
          // Not currently an option, for future use
          return part === DatePart.MM && monthSelector === "select" ? (
            <div key={part} className="w-auto max-w-none shrink-0">
              <label className="mb-2 block" htmlFor={`${name}-${part}`}>
                {t(`formattedDate.${part}`)}
              </label>
              <select
                name={`${name}-${part}`}
                id={`${name}-${part}`}
                className={cn("gc-dropdown", "w-36", meta.error && "gc-error-input")}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-required={required ? "true" : undefined}
                aria-invalid={meta.error ? "true" : undefined}
                aria-describedby={meta.error ? errorMessageId : undefined}
                data-testid="month-select"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                  <option key={month} value={month}>
                    {t(`formattedDate.months.${month}`)}
                  </option>
                ))}
              </select>
            </div>
          ) : part === DatePart.MM ? (
            <div key={part} className="gcds-input-wrapper mr-2! w-auto! max-w-none! shrink-0">
              <label className="mb-2 block" htmlFor={`${name}-${part}`}>
                {t(`formattedDate.${part}`)}
              </label>
              <div id={`${id}-description-month`} hidden>
                {t("number")}
              </div>
              <input
                name={`${name}-${part}`}
                id={`${name}-${part}`}
                // Trying removing type=number  for better UX See: #4897
                inputMode="numeric"
                aria-required={required ? "true" : undefined}
                aria-invalid={meta.error ? "true" : undefined}
                aria-describedby={getDescribedByIds(
                  meta.error ? errorMessageId : undefined,
                  `${id}-description-month`
                )}
                autoComplete={autocomplete ? "bday-month" : undefined}
                className={cn("w-16!", meta.error && "gc-error-input")}
                value={dateObject?.MM || ""}
                onChange={(e) => setSelectedMonth(e.target.value)}
                data-testid="month-number"
              />
            </div>
          ) : part === DatePart.YYYY ? (
            <div key={part} className="gcds-input-wrapper mr-2! w-auto! max-w-none! shrink-0">
              <label className="mb-2 block" htmlFor={`${name}-${part}`}>
                {t(`formattedDate.${part}`)}
              </label>
              <div id={`${id}-description-year`} hidden>
                {t("number")}
              </div>
              <input
                name={`${name}-${part}`}
                id={`${name}-${part}`}
                // Trying removing type=number for better UX See: #4897
                inputMode="numeric"
                aria-required={required ? "true" : undefined}
                aria-invalid={meta.error ? "true" : undefined}
                aria-describedby={getDescribedByIds(
                  meta.error ? errorMessageId : undefined,
                  `${id}-description-year`
                )}
                autoComplete={autocomplete ? "bday-year" : undefined}
                className={cn("w-28!", meta.error && "gc-error-input")}
                value={dateObject?.YYYY || ""}
                onChange={(e) => setSelectedYear(e.target.value)}
                data-testid="year-number"
              />
            </div>
          ) : (
            <div key={part} className="gcds-input-wrapper mr-2! w-auto! max-w-none! shrink-0">
              <label className="mr-2! mb-2 block" htmlFor={`${name}-${part}`}>
                {t(`formattedDate.${part}`)}
              </label>
              <div id={`${id}-description-day`} hidden>
                {t("number")}
              </div>
              <input
                name={`${name}-${part}`}
                id={`${name}-${part}`}
                // Trying removing number for better UX See: #4897
                inputMode="numeric"
                aria-required={required ? "true" : undefined}
                aria-invalid={meta.error ? "true" : undefined}
                aria-describedby={getDescribedByIds(
                  meta.error ? errorMessageId : undefined,
                  `${id}-description-day`
                )}
                autoComplete={autocomplete ? "bday-day" : undefined}
                className={cn("mr-2! w-16!", meta.error && "gc-error-input")}
                value={dateObject?.DD || ""}
                onChange={(e) => setSelectedDay(e.target.value)}
                data-testid="day-number"
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
};
