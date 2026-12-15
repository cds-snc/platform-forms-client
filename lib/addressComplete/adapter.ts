import type { AddressLookupAdapter } from "@gcforms/form-components";
import {
  getAddressCompleteChoices,
  getAddressCompleteRetrieve,
  getSelectedAddress,
} from "./actions";
import { getCountryCodeFromName } from "./utils";

export const addressLookupAdapter: AddressLookupAdapter = {
  async find(query, { country, language }) {
    const result = await getAddressCompleteChoices(
      query,
      getCountryCodeFromName(country),
      language
    );
    return result.items;
  },
  async retrieve(choice, { country, language }) {
    const countryCode = getCountryCodeFromName(country);
    if (choice.Next === "Find") {
      const result = await getAddressCompleteRetrieve(choice.Id, countryCode, language);
      return result.items;
    }

    const result = await getSelectedAddress(choice.Id, countryCode, language);
    if (!result.address) {
      throw new Error(result.error ?? "Address lookup failed");
    }
    return result.address;
  },
};
