// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
});
