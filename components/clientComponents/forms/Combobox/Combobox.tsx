"use client";
import React, { useLayoutEffect, useState } from "react";
import { InputFieldProps, PropertyChoices } from "@lib/types";
import { useField } from "formik";
import { ErrorMessage } from "@clientComponents/forms";
import { useFieldError } from "@clientComponents/forms/Form/StructuredErrors";
import { useCombobox } from "downshift";
import { cn } from "@lib/utils";
import { useTranslation } from "@i18n/client";
import { useAllowDuplicateAnnouncer, AllowDuplicateAnnouncer } from "@gcforms/announce";
import { getDescribedByIds, getErrorMessageId } from "@lib/a11yHelpers";
import deburr from "lodash/deburr";

interface ComboboxProps extends InputFieldProps {
  choices?: string[];
  strictValue?: boolean;
  // On mount checks the choices list and if not found falls back to this
  allChoices?: PropertyChoices[];
}

export const Combobox = (props: ComboboxProps): React.ReactElement => {
  const {
    id,
    name,
    className,
    choices = [],
    required,
    ariaDescribedBy,
    strictValue,
    lang,
    allChoices,
  } = props;
  const classes = cn("gc-combobox gcds-input-wrapper", className);
  const { t } = useTranslation("common", { lng: lang });

  const [field, meta, helpers] = useField(props);
  const { message } = useFieldError(field.name);
  const { setError, setTouched, setValue } = helpers;

  const [filterText, setFilterText] = useState("");

  // Ensure the value is in the current language on mount
  useLayoutEffect(() => {
    if (!allChoices || !lang || !field.value) {
      return;
    }

    // Already have an entry in the current language?
    const lowerValue = field.value.toLowerCase();
    if (choices.some((choice) => choice.toLowerCase() === lowerValue)) {
      return;
    }

    // Entry not in the current language, look it up and set it
    const bilingualEntry = allChoices.find((choice) =>
      Object.values(choice).some(
        (value) => typeof value === "string" && value.toLowerCase() === lowerValue
      )
    );
    const translatedValue = bilingualEntry?.[lang as keyof PropertyChoices];
    if (typeof translatedValue === "string" && translatedValue) {
      setValue(translatedValue);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // ^ Intentional: run once on mount. Combobox will remount on language change via key prop key={`${id}-${lang}`}.

  // Allow normalized search text for filtering choices e.g. États-Unis becomes etats-unis
  const normalizeSearchText = (value: string): string => deburr(value).toLowerCase();
  const normalizedFilterText = normalizeSearchText(filterText);

  // Used to get the choices when the language changes
  const items = choices.filter((choice) =>
    normalizeSearchText(choice).includes(normalizedFilterText)
  );

  const getMatchingChoice = (inputValue: string) => {
    const normalizedInputValue = inputValue.trim().toLowerCase();

    return choices.find((choice) => choice.trim().toLowerCase() === normalizedInputValue);
  };

  // Clear the field on blur if value does not match a choice (full match only)
  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const matchingChoice = getMatchingChoice(inputValue);

    if (matchingChoice) {
      setValue(matchingChoice);
      setError(undefined);
    } else if (inputValue.trim()) {
      setValue("");
      setTouched(true, false);
      setError(t("input-validation.combobox-strict"));
    } else {
      setError(undefined);
    }

    if (typeof field.onBlur === "function") {
      field.onBlur(e);
    }
  };

  const { isOpen, getMenuProps, getInputProps, highlightedIndex, getItemProps, selectedItem } =
    useCombobox({
      onInputValueChange({ inputValue }) {
        setFilterText(inputValue || "");
        setError(undefined);
        setValue(inputValue);
      },
      items,
      onSelectedItemChange({ selectedItem }) {
        setError(undefined);
        setValue(selectedItem);
      },
      initialInputValue: field.value || "",
      // Suppress downshift's built-in live region so we can customize announcements and
      // timing for better AT support
      getA11yStatusMessage: () => "",
    });
  // Announce either a) the option item count when results are available, or b) a no-results
  // message when the list is empty.
  const targetMessage = isOpen
    ? items.length > 0
      ? t("combobox-results-available", { count: items.length })
      : t("combobox-no-results")
    : "";

  const { bump, announcedMessage } = useAllowDuplicateAnnouncer({
    message: targetMessage,
    delayCondition: isOpen && items.length > 0,
    isActive: isOpen,
  });

  /**
   * aria-lablledby is provided by getInputProps(). Since we're not creating a lablel
   * for the input here, we need to remove it to avoid accessibility issues.
   */
  const inputProps = getInputProps(
    strictValue
      ? {
          onBlur: handleBlur,
        }
      : undefined
  );
  if ("aria-labelledby" in inputProps) {
    delete inputProps["aria-labelledby"];
  }

  inputProps.value = field.value || "";
  const errorMessageId = getErrorMessageId(id);
  const describedBy = getDescribedByIds(
    meta.error ? errorMessageId : undefined,
    ariaDescribedBy,
    `${id}-hint`
  );

  return (
    <>
      <div className={classes} data-testid="combobox" {...(lang && { lang })}>
        {message && <ErrorMessage id={errorMessageId}>{message}</ErrorMessage>}

        {/* Keyboard/touch instructions for AT users, always rendered alongside any passed description. */}
        <span id={`${id}-hint`} className="sr-only">
          {t("combobox-input-hint")}
        </span>

        {/* Note: downshift manages role="combobox", aria-activedescendant, and aria-expanded */}
        <input
          {...inputProps}
          aria-describedby={describedBy}
          id={id}
          aria-required={required ? "true" : undefined}
          aria-invalid={meta.error ? "true" : undefined}
          {...(name && { name })}
          data-testid="combobox-input"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-labelledby={`label-${id}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
        />

        <AllowDuplicateAnnouncer id={id ?? name} bump={bump} announcedMessage={announcedMessage} />

        {/* Ensure UL remains in the DOM so the aria-controls reference is never broken. */}
        {/* Note: downshift sets role="listbox"/"option". */}
        <ul
          {...getMenuProps()}
          tabIndex={-1}
          data-testid="combobox-listbox"
          data-is-strict={strictValue}
          hidden={!isOpen || items.length === 0}
          aria-labelledby={`label-${id}`}
        >
          {isOpen &&
            items.map((item, index) => (
              <li
                data-value={item}
                className={cn(
                  "min-h-11",
                  highlightedIndex === index && "bg-gcds-blue-100",
                  selectedItem === item && "font-bold"
                )}
                key={item}
                {...getItemProps({ item, index })}
                onMouseDown={(e) => {
                  // Prevent Safari blur firing before click, which closes the list early.
                  e.preventDefault();
                }}
              >
                {item}
                {/* iOS VoiceOver doesn't reliably read aria-posinset/setsize. Inline position
                    text as fallback. This technique was taken from GOV.UK accessible-autocomplete
                    and I don't fully understand it :) */}
                <span
                  style={{
                    border: 0,
                    clip: "rect(0 0 0 0)",
                    height: "1px",
                    marginBottom: "-1px",
                    marginRight: "-1px",
                    overflow: "hidden",
                    padding: 0,
                    position: "absolute",
                    whiteSpace: "nowrap",
                    width: "1px",
                  }}
                >
                  {` ${index + 1} ${t("combobox-of")} ${items.length}`}
                </span>
              </li>
            ))}
        </ul>
      </div>
    </>
  );
};
