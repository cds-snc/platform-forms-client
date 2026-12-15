"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import type {
  AddressCompleteProps,
  AddressCompleteChoice,
  AddressElements,
  Language,
} from "@gcforms/types";
import { useFormField } from "../adapters/form";
import { useAddressLookup } from "../adapters/address";
import { ErrorMessage } from "../ErrorMessage/ErrorMessage";
import { getErrorMessageId } from "../a11y";
import { safeJSONParse } from "../utils";
import { useTranslation } from "../i18n";

const defaultAddress: AddressElements = {
  streetAddress: "",
  city: "",
  province: "",
  postalCode: "",
  country: "Canada",
};

type AddressErrors = Partial<Record<keyof AddressElements, string | null>>;

const getAddressErrors = (error: unknown): AddressErrors =>
  error && typeof error === "object" && "fields" in error
    ? ((error as { fields: AddressErrors }).fields ?? {})
    : {};

export function AddressComplete(props: AddressCompleteProps) {
  const { id, name, label, required, lang = "en", splitAddress = true, canadianOnly } = props;
  const language = lang === "fr" ? "fr" : "en";
  const { t } = useTranslation("form-builder", { lng: language });
  const lookup = useAddressLookup();
  const [field, meta, helpers] = useFormField<string>(props);
  const [address, setAddress] = useState<AddressElements>(
    safeJSONParse<AddressElements>(field.value as string) ?? defaultAddress
  );
  const [suggestions, setSuggestions] = useState<AddressCompleteChoice[]>([]);

  useEffect(() => {
    helpers.setValue(JSON.stringify(address));
  }, [address, helpers]);

  const update = (key: keyof AddressElements, value: string) => {
    setAddress((current) => ({ ...current, [key]: value }));
  };

  const search = async (event: ChangeEvent<HTMLInputElement>) => {
    const query = event.target.value;
    update("streetAddress", query);
    if (!lookup || query.length < 3) {
      setSuggestions([]);
      return;
    }
    try {
      setSuggestions(
        await lookup.find(query, {
          country: address.country,
          language: language as Language,
        })
      );
    } catch {
      setSuggestions([]);
    }
  };

  const selectSuggestion = async (choice: AddressCompleteChoice) => {
    if (!lookup?.retrieve) {
      update("streetAddress", choice.Text);
      setSuggestions([]);
      return;
    }
    try {
      const result = await lookup.retrieve(choice, {
        country: address.country,
        language: language as Language,
      });
      if (Array.isArray(result)) {
        setSuggestions(result);
        return;
      }
      setAddress(result);
    } catch {
      update("streetAddress", choice.Text);
    }
    setSuggestions([]);
  };

  const addressErrors = getAddressErrors(meta.error);
  const topLevelError = typeof meta.error === "string" ? meta.error : undefined;
  const describedBy = topLevelError ? getErrorMessageId(id) : undefined;
  const fields = useMemo(
    () =>
      splitAddress
        ? ([
            ["city", t("address.city")],
            ["province", t(canadianOnly ? "address.province" : "address.provinceOrState")],
            ["postalCode", t(canadianOnly ? "address.postalCode" : "address.postalCodeOrZip")],
          ] as const)
        : [],
    [canadianOnly, splitAddress, t]
  );

  return (
    <fieldset id={id} aria-describedby={describedBy} data-testid="address-complete">
      {label && <legend className="gcds-label">{label}</legend>}
      {topLevelError && <ErrorMessage id={describedBy}>{topLevelError}</ErrorMessage>}
      <label htmlFor={`${name}-streetAddress`}>{t("address.streetAddress")}</label>
      {addressErrors.streetAddress && (
        <ErrorMessage id={getErrorMessageId(`${name}-streetAddress`)}>
          {addressErrors.streetAddress}
        </ErrorMessage>
      )}
      <input
        id={`${name}-streetAddress`}
        name={`${name}-streetAddress`}
        value={address.streetAddress}
        required={required}
        onChange={search}
        list={lookup ? `${name}-suggestions` : undefined}
        aria-invalid={addressErrors.streetAddress || topLevelError ? "true" : undefined}
        aria-describedby={
          addressErrors.streetAddress ? getErrorMessageId(`${name}-streetAddress`) : undefined
        }
      />
      {lookup && suggestions.length > 0 && (
        <datalist id={`${name}-suggestions`}>
          {suggestions.map((choice) => (
            <option key={choice.Id} value={choice.Text} onClick={() => selectSuggestion(choice)}>
              {choice.Text}, {choice.Description}
            </option>
          ))}
        </datalist>
      )}
      {fields.map(([key, text]) => (
        <div key={key}>
          <label htmlFor={`${name}-${key === "postalCode" ? "postal" : key}`}>{text}</label>
          {addressErrors[key] && (
            <ErrorMessage
              id={getErrorMessageId(`${name}-${key === "postalCode" ? "postal" : key}`)}
            >
              {addressErrors[key]}
            </ErrorMessage>
          )}
          <input
            id={`${name}-${key === "postalCode" ? "postal" : key}`}
            name={`${name}-${key === "postalCode" ? "postal" : key}`}
            value={address[key]}
            required={required}
            aria-invalid={addressErrors[key] ? "true" : undefined}
            aria-describedby={
              addressErrors[key]
                ? getErrorMessageId(`${name}-${key === "postalCode" ? "postal" : key}`)
                : undefined
            }
            onChange={(event) => update(key, event.target.value)}
          />
        </div>
      ))}
      {!canadianOnly && (
        <div>
          <label htmlFor={`${name}-country`}>{t("address.country")}</label>
          <input
            id={`${name}-country`}
            name={`${name}-country`}
            value={address.country}
            onChange={(event) => update("country", event.target.value)}
          />
        </div>
      )}
    </fieldset>
  );
}
