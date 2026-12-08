import { ValidationErrorCode } from "./validationErrorTypes";
import { FormElement, FormElementTypes } from "@gcforms/types";
import { isFieldResponseValid } from "./validation";
import { validateFieldResponse } from "./validateFieldResponse";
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

describe("combined field validation", () => {
  const email: FormElement = {
    ...textField,
    properties: { ...textField.properties, autoComplete: "email" },
  };

  it("preserves rule priority without losing type diagnostics", () => {
    const result = validateFieldResponse("bad", email);
    expect(result.error).toEqual({ code: ValidationErrorCode.InvalidEmail });
    expect(result.ruleError).toEqual(result.error);
    expect(result.typeMismatch).toEqual({
      error: { code: ValidationErrorCode.MismatchedType },
      details: { elementId: 1, type: FormElementTypes.textField, value: "bad" },
    });
  });

  it("checks types without configured rules", () => {
    const element = { ...email, properties: { ...email.properties, validation: undefined } };
    expect(validateFieldResponse("bad", element).error).toEqual({
      code: ValidationErrorCode.MismatchedType,
    });
  });

  it.each([undefined, null, ""])("skips type checks for empty optional answers: %j", (value) => {
    const element = {
      ...email,
      properties: { ...email.properties, validation: { required: false } },
    };
    expect(validateFieldResponse(value, element)).toEqual({
      error: null,
      ruleError: null,
      typeMismatch: undefined,
    });
  });

  it("retains required errors without a type diagnostic for empty answers", () => {
    expect(validateFieldResponse("", email)).toEqual({
      error: { code: ValidationErrorCode.Required },
      ruleError: { code: ValidationErrorCode.Required },
      typeMismatch: undefined,
    });
  });
});

describe("structured field validation", () => {
  it("preserves input cap, required, pattern and length priority", () => {
    expect(isFieldResponseValid("x".repeat(10002), textField)).toEqual({
      code: ValidationErrorCode.InputTooLong,
      count: 2,
    });
    expect(isFieldResponseValid("", textField)).toEqual({ code: ValidationErrorCode.Required });
    expect(isFieldResponseValid("bad", textField)).toEqual({ code: ValidationErrorCode.InvalidEmail });
    expect(isFieldResponseValid("a@b.ca", textField)).toEqual({ code: ValidationErrorCode.MaxLength, count: 4 });
  });

  it("keeps the file size limit as metadata without changing file error priority", () => {
    const element: FormElement = {
      id: 1,
      type: FormElementTypes.fileInput,
      properties: { ...textField.properties, validation: { required: true } },
    };
    expect(isFieldResponseValid({ name: "test.exe", size: MAX_FILE_SIZE + 1 }, element)).toEqual({
      code: ValidationErrorCode.InvalidFileType,
    });
    expect(isFieldResponseValid({ name: "test.pdf", size: MAX_FILE_SIZE + 1 }, element)).toEqual({
      code: ValidationErrorCode.FileTooLarge,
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
            city: { code: ValidationErrorCode.Required },
            province: null,
            postalCode: null,
          },
        },
      },
    ]);
  });

  it("does not change JSON or custom regex exception behavior", () => {
    expect(() =>
      isFieldResponseValid("not json", {
        id: 1,
        type: FormElementTypes.formattedDate,
        properties: { ...textField.properties, validation: { required: false } },
      })
    ).toThrow(SyntaxError);
    expect(() =>
      isFieldResponseValid("value", {
        ...textField,
        properties: {
          ...textField.properties,
          validation: { required: false, type: "custom", regex: "[" },
        },
      })
    ).toThrow(SyntaxError);
  });
});
