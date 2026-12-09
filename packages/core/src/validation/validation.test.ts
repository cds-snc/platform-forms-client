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

  it("keeps malformed rule-less answers in the shared type details", () => {
    const element = {
      ...email,
      type: FormElementTypes.formattedDate,
      properties: { ...email.properties, validation: undefined },
    };
    const result = validateFieldResponse("not json", element);
    expect(result.ruleError).toBeNull();
    expect(result.error).toEqual({ code: ValidationErrorCode.MismatchedType });
    expect(result.typeMismatch?.details).toEqual({
      elementId: 1,
      type: FormElementTypes.formattedDate,
      value: "not json",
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
    expect(isFieldResponseValid("bad", textField)).toEqual({
      code: ValidationErrorCode.InvalidEmail,
    });
    expect(isFieldResponseValid("a@b.ca", textField)).toEqual({
      code: ValidationErrorCode.MaxLength,
      count: 4,
    });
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

  it("returns structured errors for malformed JSON and custom regex syntax", () => {
    expect(
      isFieldResponseValid("not json", {
        id: 1,
        type: FormElementTypes.formattedDate,
        properties: { ...textField.properties, validation: { required: false } },
      })
    ).toEqual({ code: ValidationErrorCode.InvalidDate });
    expect(
      isFieldResponseValid("value", {
        ...textField,
        properties: {
          ...textField.properties,
          validation: { required: false, type: "custom", regex: "[" },
        },
      })
    ).toEqual({ code: ValidationErrorCode.UnsafeRegex });
  });

  it.each([
    [FormElementTypes.dynamicRow, {}],
    [FormElementTypes.dynamicRow, [null]],
    [FormElementTypes.dynamicRow, [[]]],
    [FormElementTypes.fileInput, { name: 12, size: "large" }],
    [FormElementTypes.fileInput, { name: "test.pdf", size: -1 }],
    [FormElementTypes.checkbox, ["valid", {}]],
    [FormElementTypes.textField, {}],
    [FormElementTypes.addressComplete, '{"city":42}'],
  ])("returns a mismatch for malformed %s responses", (type, value) => {
    expect(
      isFieldResponseValid(value, {
        ...textField,
        type,
        properties: { ...textField.properties, validation: { required: false } },
      })
    ).toEqual({ code: ValidationErrorCode.MismatchedType });
  });

  it.each([undefined, null, "", { name: null, size: null, content: null }])(
    "allows an empty optional file response: %j",
    (value) => {
      const element: FormElement = {
        ...textField,
        type: FormElementTypes.fileInput,
        properties: { ...textField.properties, validation: { required: false } },
      };
      expect(isFieldResponseValid(value, element)).toBeNull();
      expect(validateFieldResponse(value, element).error).toBeNull();
      element.properties.validation = { required: true };
      expect(isFieldResponseValid(value, element)).toEqual({ code: ValidationErrorCode.Required });
    }
  );

  it.each([FormElementTypes.textField, FormElementTypes.textArea, FormElementTypes.combobox])(
    "treats a missing %s answer as empty",
    (type) => {
      expect(isFieldResponseValid(undefined, { ...textField, type })).toEqual({
        code: ValidationErrorCode.Required,
      });
      expect(
        isFieldResponseValid(undefined, {
          ...textField,
          type,
          properties: { ...textField.properties, validation: { required: false, maxLength: 2 } },
        })
      ).toBeNull();
    }
  );

  it("does not hide unexpected parser failures", () => {
    const failure = new Error("Unexpected parser failure");
    const parse = vi.spyOn(JSON, "parse").mockImplementation(() => {
      throw failure;
    });
    try {
      expect(() =>
        isFieldResponseValid("{}", {
          ...textField,
          type: FormElementTypes.formattedDate,
        })
      ).toThrow(failure);
    } finally {
      parse.mockRestore();
    }
  });
});
