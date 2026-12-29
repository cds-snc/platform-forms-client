import type { Language } from "../types";

export interface ReviewLabels {
  address: {
    streetAddress: string;
    city: string;
    province: string;
    postalCode: string;
    provinceOrState: string;
    postalCodeOrZip: string;
    country: string;
  };
  fileUnits: {
    bytes: string;
    KB: string;
    MB: string;
  };
}

export const defaultReviewLabels: ReviewLabels = {
  address: {
    streetAddress: "Street name",
    city: "City or town",
    province: "Province or territory",
    postalCode: "Postal code",
    provinceOrState: "Province, territory, or state",
    postalCodeOrZip: "Postal or zip code",
    country: "Country",
  },
  fileUnits: {
    bytes: "bytes",
    KB: "KB",
    MB: "MB",
  },
};

export const frenchReviewLabels: ReviewLabels = {
  address: {
    streetAddress: "Nom de la rue",
    city: "Ville ou localité",
    province: "Province ou territoire",
    postalCode: "Code postal",
    provinceOrState: "Province, territoire ou État",
    postalCodeOrZip: "Code postal",
    country: "Pays",
  },
  fileUnits: {
    bytes: "octets",
    KB: "Ko",
    MB: "Mo",
  },
};

export const getReviewLabels = (language: Language) =>
  language === "fr" ? frenchReviewLabels : defaultReviewLabels;
