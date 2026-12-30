/**
 * @vitest-environment jsdom
 */
import React from "react";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, afterEach, beforeAll, vi } from "vitest";
import { Form } from "@clientComponents/forms/Form/Form";
import { GenerateElement } from "@lib/formBuilder";
import { Formik, useFormikContext, type FormikValues, type FormikErrors } from "formik";
import { createInstance } from "i18next";
import { GCFormsProvider } from "@lib/hooks/useGCFormContext";
import { FormElementTypes, type FormElement, type PublicFormRecord } from "@gcforms/types";
import { isFieldResponseValid } from "@gcforms/core";
import { formatElementError } from "@lib/validation/formatErrors";
import { DynamicGroup } from "./DynamicRow";
import en from "../../../../i18n/translations/en/common.json";
import fr from "../../../../i18n/translations/fr/common.json";

const i18n = createInstance();
vi.mock("@i18n/client", () => ({
  useTranslation: () => ({ t: i18n.t.bind(i18n), i18n }),
}));
beforeAll(async () => {
  await i18n.init({
    resources: { en: { common: en }, fr: { common: fr } },
    lng: "en",
    defaultNS: "common",
  });
});

const State = () => {
  const { values, errors, touched } = useFormikContext();
  return <output data-testid="state">{JSON.stringify({ values, errors, touched })}</output>;
};
const state = () => JSON.parse(screen.getByTestId("state").textContent!);

const dynamicRowData = {
  id: 1,
  type: "dynamicRow",
  properties: {
    titleEn: "",
    titleFr: "",
    placeholderEn: "Amount Owning",
    placeholderFr: " Montant Due",
    validation: {
      required: false,
    },
    maxNumberOfRows: 3,
    subElements: [
      {
        id: 1,
        type: "textField",
        properties: {
          titleEn: "Amount Owing",
          titleFr: "Somme due",
          placeholderEn: "",
          placeholderFr: "",
          description: "",
          validation: {
            required: false,
          },
        },
      },
      {
        id: 2,
        type: "textField",
        properties: {
          titleEn: "Nature of the amount owing (e.g. taxes, penalties, overpayments)",
          titleFr: "Nature de la somme due (p. ex., impôts, pénalités, trop payés)",
          placeholderEn: "",
          placeholderFr: "",
          description: "",
          validation: {
            required: false,
          },
        },
      },
      {
        id: 3,
        type: "textField",
        properties: {
          titleEn: "Department or agency to which amount is owed",
          titleFr: "Ministère ou organisme auquel la somme en souffrance est due",
          placeholderEn: "",
          placeholderFr: "",
          description: "",
          validation: {
            required: false,
          },
        },
      },
    ],
  },
};

const formRecord = {
  id: "test0form00000id000asdf11",
  form: {
    id: 1,
    version: 1,
    titleEn: "Test Form",
    titleFr: "Formulaire de test",
    layout: [1],
    elements: [dynamicRowData],
  },
};

describe.each([["en"], ["fr"]])("Generate a dynamic row", (lang) => {
  afterEach(cleanup);
  describe("renders without errors", () => {
    it("...initialState", () => {
      render(
        // @ts-expect-error - test data missing required FormRecord fields
        <Form formRecord={formRecord} t={(key) => key} language={lang}>
          {/* @ts-expect-error - test data has string type instead of FormElementTypes */}
          <GenerateElement element={dynamicRowData} language={lang} isTestMode={true} />
        </Form>
      );

      const titleProp = lang === "en" ? "titleEn" : "titleFr";

      // There is only 1 row on initiation
      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(1);
      // All children are present in row 1
      const dynamicRow = screen.getByTestId("dynamic-row-1");
      expect(dynamicRow).toContainElement(
        screen.getByRole("textbox", {
          name: dynamicRowData.properties.subElements[0].properties[titleProp],
        })
      );
      expect(dynamicRow).toContainElement(
        screen.getByRole("textbox", {
          name: dynamicRowData.properties.subElements[1].properties[titleProp],
        })
      );
      expect(dynamicRow).toContainElement(
        screen.getByRole("textbox", {
          name: dynamicRowData.properties.subElements[2].properties[titleProp],
        })
      );
    });
    it("Add a row", async () => {
      const user = userEvent.setup();
      render(
        // @ts-expect-error - test data missing required FormRecord fields
        <Form formRecord={formRecord} t={(key) => key} language={lang}>
          {/* @ts-expect-error - test data has string type instead of FormElementTypes */}
          <GenerateElement element={dynamicRowData} language={lang} isTestMode={true} />
        </Form>
      );
      // mocking scroll into view function (not implemented in jsdom)
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      const titleProp = lang === "en" ? "titleEn" : "titleFr";

      await user.click(screen.getByTestId("add-row-button-1"));

      // There is only 1 row on initiation
      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(2);
      const dynamicRow = screen.getByTestId("dynamic-row-1");
      // All children are present in row 1
      expect(dynamicRow).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[0].properties[titleProp],
        })[0]
      );
      expect(dynamicRow).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[1].properties[titleProp],
        })[0]
      );
      expect(dynamicRow).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[2].properties[titleProp],
        })[0]
      );
      const dynamicRow2 = screen.getByTestId("dynamic-row-2");
      expect(dynamicRow2).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[0].properties[titleProp],
        })[1]
      );
      expect(dynamicRow2).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[1].properties[titleProp],
        })[1]
      );
      expect(dynamicRow2).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[2].properties[titleProp],
        })[1]
      );
    });
    it("Delete a row", async () => {
      const user = userEvent.setup();
      render(
        // @ts-expect-error - test data missing required FormRecord fields
        <Form formRecord={formRecord} t={(key) => key} language={lang}>
          {/* @ts-expect-error - test data has string type instead of FormElementTypes */}
          <GenerateElement element={dynamicRowData} language={lang} isTestMode={true} />
        </Form>
      );
      // mocking scroll into view function (not implemented in jsdom)
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      // Add a new row to ensure we have 2 rows
      await user.click(screen.getByTestId("add-row-button-1"));

      const titleProp = lang === "en" ? "titleEn" : "titleFr";

      await user.click(screen.getByTestId("delete-row-button-1.1"));

      // There is only 1 row on initiation
      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(1);
      // All children are present in row 1
      const dynamicRow = screen.getByTestId("dynamic-row-1");
      expect(dynamicRow).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[0].properties[titleProp],
        })[0]
      );
      expect(dynamicRow).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[1].properties[titleProp],
        })[0]
      );
      expect(dynamicRow).toContainElement(
        screen.queryAllByRole("textbox", {
          name: dynamicRowData.properties.subElements[2].properties[titleProp],
        })[0]
      );
    });
    it("Data reorders properly after row deletion", async () => {
      const user = userEvent.setup();
      render(
        // @ts-expect-error - test data missing required FormRecord fields
        <Form formRecord={formRecord} t={(key) => key} language={lang}>
          {/* @ts-expect-error - test data has string type instead of FormElementTypes */}
          <GenerateElement element={dynamicRowData} language={lang} isTestMode={true} />
        </Form>
      );
      // mocking scroll into view function (not implemented in jsdom)
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      // Add 2 new rows to ensure we have 3 rows
      await user.click(screen.getByTestId("add-row-button-1"));
      await user.click(screen.getByTestId("add-row-button-1"));

      expect(screen.getAllByTestId("dynamic-row", { exact: false })).toHaveLength(3);

      // Fill Fields with Data.

      let fields = screen.getAllByTestId("textInput");
      let index = 0;
      for (const field of fields) {
        // userEvent.type needs to be run sequentially
        // eslint-disable-next-line no-await-in-loop
        await user.type(field, index.toString());

        index++;
      }

      // Delete first Row
      await user.click(screen.getByTestId("delete-row-button-1.0"));

      // check values
      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(2);
      fields = screen.getAllByTestId("textInput");
      expect(fields).toHaveLength(6);
      const fieldValues = fields.map((field) => (field as HTMLInputElement).value);
      // values [0, 1, 2] were deleted with row 1
      expect(fieldValues).toEqual(["3", "4", "5", "6", "7", "8"]);
    });

    it("Maximum number of rows", async () => {
      const user = userEvent.setup();
      render(
        // @ts-expect-error - test data missing required FormRecord fields
        <Form formRecord={formRecord} t={(key) => key} language={lang}>
          {/* @ts-expect-error - test data has string type instead of FormElementTypes */}
          <GenerateElement element={dynamicRowData} language={lang} isTestMode={true} />
        </Form>
      );

      // mocking scroll into view function (not implemented in jsdom)
      window.HTMLElement.prototype.scrollIntoView = vi.fn();

      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(1);

      await user.click(screen.getByTestId("add-row-button-1"));

      expect(screen.queryAllByTestId("add-row-button-1")).toHaveLength(1);
      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(2);

      await user.click(screen.getByTestId("add-row-button-1"));

      expect(screen.queryAllByTestId("add-row-button-1")).toHaveLength(0);
      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(3);

      await user.click(screen.getByTestId("delete-row-button-1.0"));

      expect(screen.queryAllByTestId("add-row-button-1")).toHaveLength(1);
      expect(screen.queryAllByTestId("dynamic-row", { exact: false })).toHaveLength(2);
    });
  });
});


describe.each(["en", "fr"] as const)("keeping row values and errors in sync (%s)", (language) => {
  afterEach(cleanup);
  const text = {
    id: 2,
    type: FormElementTypes.textField,
    properties: {
      titleEn: "Question",
      titleFr: "Question",
      validation: { required: true },
    },
  } as FormElement;
  const address = {
    ...text,
    id: 3,
    type: FormElementTypes.addressComplete,
  } as FormElement;
  const children = [text, address, { ...text, id: 4, type: FormElementTypes.textArea }];
  const row = {
    id: 1,
    type: FormElementTypes.dynamicRow,
    properties: { subElements: children },
  } as FormElement;
  const record = {
    id: "test",
    form: { elements: [row], layout: [1] },
  } as unknown as PublicFormRecord;
  const values = [
    { 0: "first", 1: JSON.stringify({ city: "Ottawa" }), 2: "" },
    { 0: "", 1: JSON.stringify({ city: "Ottawa" }), 2: "" },
    { 0: "", 1: JSON.stringify({ city: "Ottawa" }), 2: "" },
  ];
  const message = (element: FormElement, value: string, entry: number) =>
    formatElementError(
      isFieldResponseValid(value, element)!,
      element,
      language,
      i18n.t.bind(i18n),
      entry
    );
  const initialErrors = () =>
    values.map((value, index) => ({
      0: index === 0 ? "External error" : message(text, value[0], index + 1),
      1: {
        ...(message(address, value[1], index + 1) as object),
        fields: {
          ...(message(address, value[1], index + 1) as { fields: object }).fields,
          postalCode: "External postal error",
        },
        external: "Unknown address property",
      },
      99: "Unknown field",
    }));
  const touched = [{ 0: true }, { 1: { fields: { city: true } } }, { 0: false }];
  const mount = (count = 3) => {
    const errors = initialErrors().slice(0, count);
    render(
      <GCFormsProvider formRecord={record}>
        <Formik<FormikValues>
          initialValues={{ 1: values.slice(0, count) }}
          initialErrors={{ 1: errors } as unknown as FormikErrors<FormikValues>}
          initialTouched={{ 1: touched.slice(0, count) }}
          validateOnChange={false}
          validateOnBlur={false}
          onSubmit={vi.fn()}
        >
          <>
            <DynamicGroup name="1" rowElements={children} lang={language} />
            <State />
          </>
        </Formik>
      </GCFormsProvider>
    );
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    return errors;
  };

  it("adding preserves existing errors/touched without showing errors on the blank row", async () => {
    const errors = mount(1);
    fireEvent.click(screen.getByTestId("add-row-button-1"));
    await waitFor(() => expect(state().values[1]).toHaveLength(2));
    expect(state().errors[1]).toEqual(errors);
    expect(state().touched[1]).toEqual(touched.slice(0, 1));
    expect(state().values[1][1]).toMatchObject({ 0: "", 2: "" });
    expect(JSON.parse(state().values[1][1][1])).toMatchObject({
      streetAddress: "",
      city: "",
      province: "",
      postalCode: "",
    });
    expect(children.every((element) => element.subId === undefined)).toBe(true);
  });

  it.each([0, 1, 2])(
    "deleting row %s aligns state and refreshes only known errors",
    async (index) => {
      const errors = mount();
      fireEvent.click(screen.getByTestId(`delete-row-button-1.${index}`));
      const remainingValues = values.filter((_, i) => i !== index);
      const expected = errors
        .filter((_, i) => i !== index)
        .map((error, i) => ({
          ...error,
          0: error[0] === "External error" ? error[0] : message(text, remainingValues[i][0], i + 1),
          1: {
            ...(message(address, remainingValues[i][1], i + 1) as object),
            fields: {
              ...(message(address, remainingValues[i][1], i + 1) as { fields: object }).fields,
              postalCode: "External postal error",
            },
            external: "Unknown address property",
          },
        }));
      await waitFor(() => expect(state().errors[1]).toEqual(expected));
      expect(state().values[1]).toEqual(remainingValues);
      expect(state().touched[1]).toEqual(touched.filter((_, i) => i !== index));
      expect(state().errors[1].every((error: Record<string, unknown>) => !error[2])).toBe(true);

      // Stable row identity prevents deletion from being mistaken for a field edit.
      const input = document.getElementById("1.1.0")!;
      fireEvent.change(input, { target: { value: "valid" } });
      await waitFor(() => expect(state().errors[1][1][0]).toBeUndefined());
      expect(state().errors[1][0][0]).toEqual(expected[0][0]);
    }
  );

  it("persists the fallback initial row before adding to an empty array", async () => {
    mount(0);
    await waitFor(() => expect(state().values[1]).toHaveLength(1));
    fireEvent.click(screen.getByTestId("add-row-button-1"));
    await waitFor(() => expect(state().values[1]).toHaveLength(2));
    expect(screen.getAllByTestId("dynamic-row", { exact: false })).toHaveLength(2);
    expect(state().errors[1]).toEqual([]);
  });
});
