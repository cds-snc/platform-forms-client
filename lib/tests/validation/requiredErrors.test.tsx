/**
 * @vitest-environment jsdom
 */
import { ValidationErrorCode } from "@gcforms/core";
import { createInstance } from "i18next";
import { FormElement, FormElementTypes } from "@gcforms/types";
import { validateOnSubmit, type ValidationError, type ValidationErrors } from "@gcforms/core";
import type { PublicFormRecord } from "@gcforms/types";
import { formatErrors } from "@lib/validation/formatErrors";
import en from "../../../i18n/translations/en/common.json";
import fr from "../../../i18n/translations/fr/common.json";

const i18n = createInstance();
vi.mock("@i18n/client", () => ({
  useTranslation: () => ({ t: i18n.t.bind(i18n) }),
}));

beforeAll(async () => {
  await i18n.init({
    resources: { en: { common: en }, fr: { common: fr } },
    defaultNS: "common",
    lng: "en",
  });
});

describe.each(["en", "fr"] as const)("required errors (%s)", (language) => {
  test.each([
    [ValidationErrorCode.PatternMismatch, "regex"],
    [ValidationErrorCode.InvalidEmail, "email"],
    [ValidationErrorCode.InvalidPhone, "phone"],
    [ValidationErrorCode.InvalidDate, "date-invalid"],
    [ValidationErrorCode.InvalidFileType, "file-type-invalid"],
  ] as const)(
    "formats %s identically for inline and summary without entry numbers",
    async (code, errorKey) => {
      await i18n.changeLanguage(language);
      const element: FormElement = {
        id: 1,
        type: FormElementTypes.textField,
        properties: { titleEn: "Question", titleFr: "Question FR" },
      };
      const parent: FormElement = {
        id: 2,
        type: FormElementTypes.dynamicRow,
        properties: { titleEn: "People", titleFr: "Personnes", subElements: [element] },
      };
      const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
      const message = t(`input-validation.${errorKey}`);
      const expected = `${message.replace(/\.$/, "")}: ${language === "en" ? "Question" : "Question FR"}`;
      const formatted = formatErrors(
        { 1: { code }, 2: [{ 0: { code } }] },
        [element, parent],
        language,
        t
      );
      expect(formatted).toEqual({ 1: expected, 2: [{ 0: expected }] });
    }
  );
  test.each([
    [FormElementTypes.textField, "default"],
    [FormElementTypes.textArea, "default"],
    [FormElementTypes.numberInput, "default"],
    [FormElementTypes.radio, "default"],
    [FormElementTypes.starRating, "default"],
    [FormElementTypes.combobox, "default"],
    [FormElementTypes.checkbox, "checkbox"],
    [FormElementTypes.dropdown, "select"],
    [FormElementTypes.fileInput, "file-input"],
    [FormElementTypes.formattedDate, "date-invalid"],
    [FormElementTypes.attestation, "check-all"],
  ] as const)(
    "%s uses the same question-specific wording inline and in the summary",
    async (type, key) => {
      await i18n.changeLanguage(language);
      const element: FormElement = {
        id: 1,
        type: type === FormElementTypes.attestation ? FormElementTypes.checkbox : type,
        properties: {
          titleEn: "Question",
          titleFr: "Question FR",
          validation: { required: true, all: type === FormElementTypes.attestation },
        },
      };
      const parent: FormElement = {
        id: 2,
        type: FormElementTypes.dynamicRow,
        properties: { titleEn: "People", titleFr: "Personnes", subElements: [element] },
      };
      const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
      const required: ValidationError = {
        code: type === FormElementTypes.attestation ? ValidationErrorCode.AllCheckboxesRequired : ValidationErrorCode.Required,
      };
      const errors = { 1: required, 2: [{ 0: required }, { 0: required }] };
      const formatted = formatErrors(errors, [element, parent], language, t);
      const expected = t(`input-validation.error-list.${key}`, {
        question: language === "en" ? "Question" : "Question FR",
      });
      const repeatedExpected = (count: number) =>
        t(`input-validation.error-list.${key}`, {
          question: t("input-validation.error-list.entry-question", {
            count,
            question: language === "en" ? "Question" : "Question FR",
          }),
        });
      expect(formatted).toEqual({
        1: expected,
        2: [{ 0: repeatedExpected(1) }, { 0: repeatedExpected(2) }],
      });
      expect(formatErrors({ 2: [{ 0: required }] }, [parent], language, t)).toEqual({
        2: [{ 0: repeatedExpected(1) }],
      });
      expect(errors[1]).toBe(required);
    }
  );

  test("preserves invalid-input errors and formats address subfield errors", async () => {
    await i18n.changeLanguage(language);
    const element: FormElement = {
      id: 1,
      type: FormElementTypes.addressComplete,
      properties: { titleEn: "Address", titleFr: "Adresse" },
    };
    const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
    const invalid = t("input-validation.email");
    expect(formatErrors({ 1: { code: ValidationErrorCode.InvalidEmail } }, [element], language, t)).toEqual({
      1: `${invalid.replace(/\.$/, "")}: ${language === "en" ? "Address" : "Adresse"}`,
    });
    const formatted = formatErrors(
      {
        1: {
          fields: {
            streetAddress: null,
            city: { code: ValidationErrorCode.Required },
            province: null,
            postalCode: null,
          },
        },
      },
      [element],
      language,
      t
    );
    expect(formatted).toEqual({
      1: {
        fields: {
          streetAddress: null,
          city: t("input-validation.error-list.default", {
            question: language === "en" ? "City or town" : "Ville ou communauté",
          }),
          province: null,
          postalCode: null,
        },
      },
    });
  });

  test("formats repeated address required and invalid fields without changing nulls", () => {
    const address: FormElement = {
      id: 8,
      type: FormElementTypes.addressComplete,
      properties: { titleEn: "Address", titleFr: "Adresse" },
    };
    const parent: FormElement = {
      id: 2,
      type: FormElementTypes.dynamicRow,
      properties: { titleEn: "Addresses", titleFr: "Adresses", subElements: [address] },
    };
    const errors: ValidationErrors = {
      2: [
        {},
        {
          0: {
            fields: {
              streetAddress: null,
              city: { code: ValidationErrorCode.Required },
              province: null,
              postalCode: { code: ValidationErrorCode.PatternMismatch },
            },
          },
        },
      ],
    };
    const original = structuredClone(errors);
    const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
    const formatted = formatErrors(errors, [parent], language, t);
    expect(formatted).toEqual({
      2: [
        {},
        {
          0: {
            fields: {
              streetAddress: null,
              city:
                language === "en"
                  ? "Enter an answer for: Entry 2 - City or town"
                  : "Saisissez une réponse pour : Entrée 2 - Ville ou communauté",
              province: null,
              postalCode: `${t("input-validation.regex", { lng: language }).replace(/\.$/, "")}: ${
                language === "en" ? "Postal code" : "Code postal"
              }`,
            },
          },
        },
      ],
    });
    expect(errors).toEqual(original);
  });

  test.each([
    [{ code: ValidationErrorCode.MinValue, min: -2.5 }, "input-validation.too-small", { min: "-2.5" }],
    [{ code: ValidationErrorCode.MaxValue, max: 10 }, "input-validation.too-large", { max: "10" }],
    [{ code: ValidationErrorCode.MaxLength, count: 1 }, "formElements.characterCount.exceeded", { count: 1 }],
    [{ code: ValidationErrorCode.MaxLength, count: 3 }, "formElements.characterCount.exceeded", { count: 3 }],
    [{ code: ValidationErrorCode.FileTooLarge, maxSizeInMb: 10 }, "input-validation.file-size-too-large", {}],
  ] satisfies Array<[ValidationError, string, Record<string, unknown>]>)(
    "interpolates %j at the presentation boundary",
    (error, key, params) => {
      const element: FormElement = {
        id: 1,
        type: FormElementTypes.textField,
        properties: { titleEn: "Question", titleFr: "Question FR" },
      };
      const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
      const message = t(key, { ...params, lng: language });
      expect(formatErrors({ 1: error }, [element], language, t)).toEqual({
        1: `${message.replace(/\.$/, "")}: ${language === "en" ? "Question" : "Question FR"}`,
      });
    }
  );

  test("combines the input cap and excess count messages", () => {
    const element: FormElement = {
      id: 1,
      type: FormElementTypes.textArea,
      properties: { titleEn: "Question", titleFr: "Question FR" },
    };
    const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
    const message = `${t("input-validation.too-many-characters", { lng: language })} ${t(
      "formElements.characterCount.exceeded",
      { count: 2, lng: language }
    )}`;
    expect(
      formatErrors({ 1: { code: ValidationErrorCode.InputTooLong, count: 2 } }, [element], language, t)
    ).toEqual({
      1: `${message.replace(/\.$/, "")}: ${language === "en" ? "Question" : "Question FR"}`,
    });
  });

  test("preserves sparse row positions when formatting rule-less type mismatches", () => {
    const element: FormElement = {
      id: 9,
      type: FormElementTypes.textField,
      properties: { titleEn: "Question", titleFr: "Question FR" },
    };
    const parent: FormElement = {
      id: 2,
      type: FormElementTypes.dynamicRow,
      properties: { titleEn: "People", titleFr: "Personnes", subElements: [element] },
    };
    const errors = validateOnSubmit(
      { 2: [{ 0: "valid" }, { 0: 42 }] },
      { formRecord: { form: { elements: [parent] } } as PublicFormRecord }
    );
    const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
    const message = t("input-validation.mismatched-type", { lng: language }).replace(/\.$/, "");
    const rows = formatErrors(errors, [parent], language, t)[2] as Record<string, unknown>[];
    expect(rows).toHaveLength(2);
    expect(0 in rows).toBe(false);
    expect(rows[1]).toEqual({
      0: `${message}: ${language === "en" ? "Question" : "Question FR"}`,
    });
  });
});
