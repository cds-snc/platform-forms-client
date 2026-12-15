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
      setAddress(
        await lookup.retrieve(choice, {
          country: address.country,
          language: language as Language,
        })
      );
    } catch {
      update("streetAddress", choice.Text);
    }
    setSuggestions([]);
  };

  const describedBy = meta.error ? getErrorMessageId(id) : undefined;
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
      {meta.error && <ErrorMessage id={describedBy}>{meta.error}</ErrorMessage>}
      <label htmlFor={`${name}-streetAddress`}>{t("address.streetAddress")}</label>
      <input
        id={`${name}-streetAddress`}
        name={`${name}-streetAddress`}
        value={address.streetAddress}
        required={required}
        onChange={search}
        list={lookup ? `${name}-suggestions` : undefined}
        aria-invalid={meta.error ? "true" : undefined}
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
          <label htmlFor={`${name}-${key}`}>{text}</label>
          <input
            id={`${name}-${key}`}
            name={`${name}-${key}`}
            value={address[key]}
            required={required}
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
