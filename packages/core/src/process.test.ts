import { FormElement, FormElementTypes, PublicFormRecord } from "@gcforms/types";
import contactFormRecord from "../__fixtures__/contactformRecord.json";

import { validate, validateVisibleElements } from "./process";

it("preserves rule-less nested mismatch diagnostics and sparse row indexes", () => {
  const element: FormElement = {
    id: 2,
    type: FormElementTypes.dynamicRow,
    properties: {
      titleEn: "People",
      titleFr: "Personnes",
      subElements: [
        {
          id: 9,
          type: FormElementTypes.textField,
          properties: { titleEn: "Question", titleFr: "Question FR" },
        },
      ],
    },
  };
  const { errors, valueMatchErrors } = validateVisibleElements(
    { 2: [{ 0: "valid" }, { 0: 42 }] },
    { formRecord: { form: { elements: [element] } } as PublicFormRecord }
  );
  const rows = errors[2];
  if (!Array.isArray(rows)) throw new Error("Expected repeating row errors");
  expect(rows).toHaveLength(2);
  expect(0 in rows).toBe(false);
  expect(rows[1]).toEqual({ 0: { code: "mismatched-type" } });
  expect(valueMatchErrors).toEqual({
    2: [
      {
        rowIndex: 1,
        responseKey: 0,
        subElementId: 9,
        type: FormElementTypes.textField,
        value: 42,
      },
    ],
  });
});

it("flags malformed responses while returning safe field errors", () => {
  const elements: FormElement[] = [
    {
      id: 1,
      type: FormElementTypes.formattedDate,
      properties: { titleEn: "Date", titleFr: "Date", validation: { required: false } },
    },
    {
      id: 2,
      type: FormElementTypes.dynamicRow,
      properties: {
        titleEn: "Rows",
        titleFr: "Rangées",
        validation: { required: false },
        subElements: [
          {
            id: 20,
            type: FormElementTypes.textField,
            properties: {
              titleEn: "Name",
              titleFr: "Nom",
              validation: { required: false },
            },
          },
        ],
      },
    },
  ];

  const result = validateVisibleElements(
    { 1: "not-json", 2: [{ 0: { invalid: true } }] },
    { formRecord: { form: { elements } } as PublicFormRecord }
  );

  expect(result.hasMalformedPayload).toBe(true);
  expect(result.errors).toEqual({
    1: { code: "invalid-date" },
    2: [{ 0: { code: "mismatched-type" } }],
  });
});

// https://forms-staging.cdssandbox.xyz/en/id/cmeaj61dl0001xf01aja6mnpf

describe("Form validation - start page", () => {
  it("should validate start page when empty", () => {
    const values = {};

    const currentGroup = "start";

    const errors = validate({
      values: values,
      currentGroup,
      formRecord: contactFormRecord as PublicFormRecord,
    });

    expect(errors).toStrictEqual({
      "11": { code: "required" }, // Preferred language
      "2": { code: "required" }, // Your name
    });
  });

  it("should validate start page some fields are filled in", () => {
    const values = { 11: "English" };
    const currentGroup = "start";

    const errors = validate({
      values: values,
      currentGroup,
      formRecord: contactFormRecord as PublicFormRecord,
    });

    expect(errors).toStrictEqual({
      "2": { code: "required" }, // Your name
    });
  });

  it("should show start group elements", () => {
    const values = {
      "2": "Tim",
      currentGroup: "start",
    };

    const { visibility } = validateVisibleElements(values, {
      formRecord: contactFormRecord as PublicFormRecord,
    });

    // For start page all fields are visible
    const result = new Map<string, boolean>();
    result.set("2", true); // Your name
    result.set("8", true); // How can we contact you
    result.set("9", true); // Phone #
    result.set("10", true); // Emnail
    result.set("11", true); // Preferred language

    expect(visibility).toStrictEqual(result);
  });
});

describe("Form validation - details page", () => {
  it("should show other text field when 'Other' is selected", () => {
    const values = {
      "2": "Tim",
      "9": "111-222-3333",
      "10": "Tim@example.com",
      "11": "English",
      "12": "Other",
      "13": "Other text field",
      currentGroup: "b0e74a96-fa9e-43f4-8573-4b4ba23d65e5",
    };

    const { visibility } = validateVisibleElements(values, {
      formRecord: contactFormRecord as PublicFormRecord,
    });

    // For details page 'Other'  is selected so the 'Other' text field is visible
    const result = new Map<string, boolean>();
    result.set("12", true);
    result.set("13", true);

    expect(visibility).toStrictEqual(result);
  });

  it("should hide other text field when 'API' is selected", () => {
    const values = {
      "2": "Tim",
      "9": "111-222-3333",
      "10": "Tim@example.com",
      "11": "English",
      "12": "Request technical support with the API",
      "13": "Other text field",
      "14": "More info",
      currentGroup: "b0e74a96-fa9e-43f4-8573-4b4ba23d65e5",
    };

    const { visibility } = validateVisibleElements(values, {
      formRecord: contactFormRecord as PublicFormRecord,
    });

    // For details page 'Other'  is selected so the 'Other' text field is visible
    const result = new Map<string, boolean>();
    result.set("12", true);

    expect(visibility).toStrictEqual(result);
  });

  it("should validate details page when empty", () => {
    const values = {};
    const currentGroup = "b0e74a96-fa9e-43f4-8573-4b4ba23d65e5";

    const errors = validate({
      values: values,
      currentGroup,
      formRecord: contactFormRecord as PublicFormRecord,
    });

    expect(errors).toStrictEqual({
      "12": { code: "required" }, // Reason for reaching out
    });
  });
});
