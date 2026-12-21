// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FormElementTypes, type PublicFormRecord } from "../src";
import { FormikGeneratedForm } from "../src/adapters/formik-full-form";
import validFormTemplate from "../../../__fixtures__/validFormTemplate.json";

const formRecord: PublicFormRecord = {
  id: "standalone-form",
  isPublished: true,
  securityAttribute: "Unclassified",
  form: {
    titleEn: "Standalone form",
    titleFr: "Formulaire autonome",
    layout: [1, 2],
    elements: [
      {
        id: 1,
        type: FormElementTypes.richText,
        properties: {
          titleEn: "",
          titleFr: "",
          descriptionEn: "Framework-neutral form",
          descriptionFr: "Formulaire indépendant du cadre",
          validation: { required: false },
        },
      },
      {
        id: 2,
        type: FormElementTypes.textField,
        properties: {
          titleEn: "Your name",
          titleFr: "Votre nom",
          descriptionEn: "Enter your name",
          descriptionFr: "Saisissez votre nom",
          validation: { required: true },
        },
      },
    ],
  },
};

describe("@gcforms/form-components", () => {
  it("renders the existing multi-type public form fixture", () => {
    const fullRecord = {
      id: "fixture-form",
      isPublished: true,
      securityAttribute: "Unclassified",
      form: validFormTemplate,
    } as PublicFormRecord;

    render(
      <FormikGeneratedForm formRecord={fullRecord} language="en" onSubmit={() => undefined} />
    );

    expect(screen.getByRole("radio", { name: "Team nomination" })).toBeInTheDocument();
    expect(screen.getAllByTestId("textInput").length).toBeGreaterThan(0);
    expect(screen.getAllByTestId("dropdown").length).toBeGreaterThan(0);
    expect(screen.getAllByTestId("textarea").length).toBeGreaterThan(0);
    expect(screen.getAllByTestId("dynamic-row-1").length).toBeGreaterThan(0);
  });

  it("renders a JSON-defined form and submits through the Formik adapter", async () => {
    const onSubmit = vi.fn();

    render(
      <FormikGeneratedForm
        formRecord={formRecord}
        language="en"
        onSubmit={onSubmit}
        submit={<button type="submit">Continue</button>}
      />
    );

    expect(screen.getByText("Framework-neutral form")).toBeInTheDocument();
    const name = screen.getByRole("textbox", { name: /Your name/ });
    fireEvent.change(name, { target: { value: "Ada" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ "2": "Ada" }),
        expect.objectContaining({ setSubmitting: expect.any(Function) })
      )
    );
  });

  it("can provide grouped navigation and review from the template", async () => {
    const groupedRecord = {
      ...formRecord,
      form: {
        ...formRecord.form,
        layout: [2],
        groups: {
          start: {
            name: "start",
            titleEn: "Start",
            titleFr: "Début",
            elements: [],
            nextAction: "details",
          },
          details: {
            name: "details",
            titleEn: "Details",
            titleFr: "Détails",
            elements: ["2"],
            nextAction: "review",
          },
          review: {
            name: "review",
            titleEn: "Review",
            titleFr: "Révision",
            elements: [],
            nextAction: "end",
          },
          end: { name: "end", titleEn: "End", titleFr: "Fin", elements: [] },
        },
        groupsLayout: ["start", "details", "review", "end"],
      },
    } as PublicFormRecord;

    render(
      <FormikGeneratedForm
        formRecord={groupedRecord}
        language="en"
        onSubmit={() => undefined}
        groupNavigation
        submit={<button type="submit">Submit</button>}
      />
    );

    fireEvent.click(screen.getByTestId("nextButton"));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: /Your name/ })).toBeInTheDocument()
    );
    fireEvent.change(screen.getByRole("textbox", { name: /Your name/ }), {
      target: { value: "Ada" },
    });
    fireEvent.click(screen.getByTestId("nextButton"));

    await waitFor(() => expect(screen.getByText("Ada")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
  });

  it("supports repeating sets with type-aware defaults and managed choices", () => {
    const repeatingRecord = {
      ...formRecord,
      form: {
        ...formRecord.form,
        layout: [3],
        elements: [
          {
            id: 3,
            type: FormElementTypes.dynamicRow,
            properties: {
              titleEn: "Expenses",
              titleFr: "Dépenses",
              validation: { required: false },
              maxNumberOfRows: 2,
              subElements: [
                {
                  id: 1,
                  type: FormElementTypes.checkbox,
                  properties: {
                    titleEn: "Approved",
                    titleFr: "Approuvé",
                    choices: [
                      { en: "Yes", fr: "Oui" },
                      { en: "No", fr: "Non" },
                    ],
                    validation: { required: false },
                  },
                },
                {
                  id: 2,
                  type: FormElementTypes.combobox,
                  properties: {
                    titleEn: "Department",
                    titleFr: "Ministère",
                    managedChoices: "departments",
                    validation: { required: false },
                  },
                },
              ],
            },
          },
        ],
      },
    } as PublicFormRecord;

    const { container } = render(
      <FormikGeneratedForm
        formRecord={repeatingRecord}
        language="en"
        managedChoices={{
          departments: [{ en: "Finance", fr: "Finances" }],
        }}
        onSubmit={() => undefined}
      />
    );

    expect(screen.getAllByTestId("dynamic-row-1")).toHaveLength(1);
    expect(screen.getByRole("checkbox", { name: "Yes" })).not.toBeChecked();
    fireEvent.keyDown(screen.getByTestId("combobox-input"), { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: /Finance/ })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("add-row-button-3"));
    expect(container.querySelectorAll('[data-testid^="dynamic-row-"]')).toHaveLength(2);
    fireEvent.click(screen.getByTestId("delete-row-button-3.0"));
    expect(container.querySelectorAll('[data-testid^="dynamic-row-"]')).toHaveLength(1);
  });

  it("keeps stateful fields aligned with their row when an earlier row is removed", async () => {
    const repeatingRecord = {
      ...formRecord,
      form: {
        ...formRecord.form,
        layout: [3],
        elements: [
          {
            id: 3,
            type: FormElementTypes.dynamicRow,
            properties: {
              titleEn: "Entries",
              titleFr: "Entrées",
              validation: { required: false },
              subElements: [
                {
                  id: 1,
                  type: FormElementTypes.numberInput,
                  properties: {
                    titleEn: "Amount",
                    titleFr: "Montant",
                    validation: { required: false },
                  },
                },
                {
                  id: 2,
                  type: FormElementTypes.fileInput,
                  properties: {
                    titleEn: "File",
                    titleFr: "Fichier",
                    validation: { required: false },
                  },
                },
              ],
            },
          },
        ],
      },
    } as PublicFormRecord;

    const { container } = render(
      <FormikGeneratedForm
        formRecord={repeatingRecord}
        language="en"
        onSubmit={() => undefined}
      />
    );
    fireEvent.click(screen.getByTestId("add-row-button-3"));
    fireEvent.change(within(screen.getByTestId("dynamic-row-1")).getByRole("textbox"), {
      target: { value: "12" },
    });
    fireEvent.change(within(screen.getByTestId("dynamic-row-2")).getByRole("textbox"), {
      target: { value: "34" },
    });

    const files = container.querySelectorAll('input[type="file"]');
    fireEvent.change(files[0], {
      target: { files: [new File(["first"], "first.txt", { type: "text/plain" })] },
    });
    fireEvent.change(files[1], {
      target: { files: [new File(["second"], "second.txt", { type: "text/plain" })] },
    });
    await waitFor(() => expect(screen.getByRole("button", { name: /first.txt/ })).toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("button", { name: /second.txt/ })).toBeInTheDocument());

    fireEvent.click(screen.getByTestId("delete-row-button-3.0"));

    const remaining = within(screen.getByTestId("dynamic-row-1"));
    expect(remaining.getByRole("textbox")).toHaveValue("34");
    expect(remaining.getByRole("button", { name: /second.txt/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /first.txt/ })).not.toBeInTheDocument();
  });
});
