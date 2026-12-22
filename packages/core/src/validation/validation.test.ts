import { FormElement, FormElementTypes } from "@gcforms/types";
import { isFieldResponseValid } from "./validation";
import { MAX_FILE_SIZE } from "./file";

const textField: FormElement = {
  id: 1,
  type: FormElementTypes.textField,
  properties: {
    titleEn: "Question",
    titleFr: "Question FR",
    validation: { required: true, type: "email", maxLength: 2 },
  },
};

describe("structured field validation", () => {
  it("preserves input cap, required, pattern and length priority", () => {
    expect(isFieldResponseValid("x".repeat(10002), textField)).toEqual({
      code: "input-too-long",
      count: 2,
    });
    expect(isFieldResponseValid("", textField)).toEqual({ code: "required" });
    expect(isFieldResponseValid("bad", textField)).toEqual({ code: "invalid-email" });
    expect(isFieldResponseValid("a@b.ca", textField)).toEqual({ code: "max-length", count: 4 });
  });

  it("keeps the file size limit as metadata without changing file error priority", () => {
    const element: FormElement = {
      id: 1,
      type: FormElementTypes.fileInput,
      properties: { ...textField.properties, validation: { required: true } },
    };
    expect(isFieldResponseValid({ name: "test.exe", size: MAX_FILE_SIZE + 1 }, element)).toEqual({
      code: "invalid-file-type",
    });
    expect(isFieldResponseValid({ name: "test.pdf", size: MAX_FILE_SIZE + 1 }, element)).toEqual({
      code: "file-too-large",
      maxSizeInMb: 10,
    });
    expect(isFieldResponseValid({ name: "test.pdf", size: MAX_FILE_SIZE }, element)).toBeNull();
  });

  it("retains repeating row positions, subelement indexes and address null fields", () => {
    const element: FormElement = {
      id: 2,
      type: FormElementTypes.dynamicRow,
      properties: {
        titleEn: "People",
        titleFr: "Personnes",
        validation: { required: false },
        subElements: [
          {
            id: 8,
            type: FormElementTypes.richText,
            properties: { titleEn: "Info", titleFr: "Info FR" },
          },
          {
            id: 9,
            type: FormElementTypes.addressComplete,
            properties: { ...textField.properties, validation: { required: true } },
          },
        ],
      },
    };
    const address = {
      streetAddress: "1 Main",
      city: "Ottawa",
      province: "ON",
      postalCode: "K1A0B1",
    };
    expect(
      isFieldResponseValid(
        [{ 1: JSON.stringify(address) }, { 1: JSON.stringify({ ...address, city: "" }) }],
        element
      )
    ).toEqual([
      {},
      {
        1: {
          fields: {
            streetAddress: null,
            city: { code: "required" },
            province: null,
            postalCode: null,
          },
        },
      },
    ]);
  });

  it("returns validation errors for malformed dates and unsafe custom regexes", () => {
    expect(
      isFieldResponseValid("not json", {
        id: 1,
        type: FormElementTypes.formattedDate,
        properties: { ...textField.properties, validation: { required: false } },
      })
    ).toEqual({ code: "invalid-date" });
    expect(
      isFieldResponseValid("value", {
        ...textField,
        properties: {
          ...textField.properties,
          validation: { required: false, type: "custom", regex: "[" },
        },
      })
    ).toEqual({ code: "unsafe-regex" });
  });
});
