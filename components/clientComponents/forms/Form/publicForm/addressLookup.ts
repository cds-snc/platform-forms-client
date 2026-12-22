import { useMemo } from "react";
import type { AddressLookupAdapter } from "@gcforms/form-components";

import {
  getAddressCompleteChoices,
  getAddressCompleteRetrieve,
  getSelectedAddress,
} from "@clientComponents/forms/AddressComplete/actions";
import {
  getCountryCodeFromName,
  getCountryNameFromCode,
  matchesAddressPattern,
} from "@clientComponents/forms/AddressComplete/utils";
import { AddressCompleNext } from "@clientComponents/forms/AddressComplete/types";

export function useAddressLookupClient() {
  return useMemo<AddressLookupAdapter>(
    () => ({
      find: async (query, options) => {
        const response = await getAddressCompleteChoices(
          query,
          getCountryCodeFromName(options.country ?? "Canada"),
          options.language
        );
        return response.error ? [] : response.items;
      },
      retrieve: async (choice, options) => {
        const countryCode = getCountryCodeFromName(options.country ?? "Canada");
        const nextValue = matchesAddressPattern(choice.Next) ? AddressCompleNext.Find : choice.Next;

        if (nextValue === AddressCompleNext.Find) {
          const response = await getAddressCompleteRetrieve(
            choice.Id,
            countryCode,
            options.language
          );
          return response.error ? [] : response.items;
        }

        if (nextValue !== AddressCompleNext.Retrieve) return [];

        const response = await getSelectedAddress(choice.Id, countryCode, options.language);
        if (response.error || !response.address) return [];
        return {
          ...response.address,
          country: getCountryNameFromCode(response.address.country, options.language),
        };
      },
    }),
    []
  );
}
