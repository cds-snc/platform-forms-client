// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  FormElementTypes,
  ReviewList,
  getReviewItems,
  getReviewDynamicRows,
  type PublicFormRecord,
  type ReviewSection,
} from "../src";

const formRecord = {
  id: "review-form",
  isPublished: true,
  securityAttribute: "Unclassified",
  form: {
    titleEn: "Review form",
    titleFr: "Formulaire de révision",
    layout: [1],
    elements: [
      {
        id: 1,
        type: FormElementTypes.textField,
        properties: {
          titleEn: "Your name",
          titleFr: "Votre nom",
          validation: { required: false },
        },
      },
    ],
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
        elements: ["1"],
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

describe("review flow", () => {
  it("builds review sections from a template and values", () => {
    const items = getReviewItems({
      formRecord,
      formValues: { 1: "Ada" },
      language: "en",
    });

    expect(items).toEqual([
      expect.objectContaining({
        id: "details",
        title: "Details",
        formItems: [expect.objectContaining({ label: "Your name", values: "Ada" })],
      }),
    ]);
  });

  it("renders review items without interactive edit controls", () => {
    const items = [
      {
        id: "start",
        name: "start",
        title: "",
        formItems: [
          {
            type: FormElementTypes.textField,
            label: "Your name",
            values: "Ada",
          },
        ],
      },
    ] satisfies ReviewSection[];

    render(<ReviewList reviewItems={items} language="en" startSectionTitle="Start page" />);

    expect(screen.getByRole("heading", { name: "Start page" })).toBeInTheDocument();
    expect(screen.getByText("Your name")).toBeInTheDocument();
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders localized review lists as downloadable HTML", () => {
    const items = [
      {
        id: "address",
        name: "address",
        title: "Adresse",
        formItems: [
          {
            type: FormElementTypes.addressComplete,
            label: "Adresse",
            values: JSON.stringify({
              streetAddress: "123 Rue Principale",
              city: "Ottawa",
              province: "Ontario",
              postalCode: "K1A 0A6",
              country: "Canada",
            }),
          },
        ],
      },
    ] satisfies ReviewSection[];

    const html = renderToStaticMarkup(
      <ReviewList reviewItems={items} language="fr" startSectionTitle="Page de début" />
    );

    expect(html).toContain("Nom de la rue");
    expect(html).toContain("123 Rue Principale");
    expect(html).not.toContain("<button");
  });

  it("keeps repeating-set child values aligned when rich text is present", () => {
    const section = getReviewDynamicRows(
      {
        type: FormElementTypes.dynamicRow,
        label: "Expenses",
        values: [{ 1: ["Finance"], 2: "20" }],
        element: {
          id: 8,
          type: FormElementTypes.dynamicRow,
          properties: {
            titleEn: "Expenses",
            titleFr: "Dépenses",
            dynamicRow: {
              rowTitleEn: "Expense",
              rowTitleFr: "Dépense",
              addButtonTextEn: "Add expense",
              addButtonTextFr: "Ajouter une dépense",
              removeButtonTextEn: "Remove expense",
              removeButtonTextFr: "Supprimer une dépense",
            },
            validation: { required: false },
            subElements: [
              {
                id: 1,
                type: FormElementTypes.richText,
                properties: { titleEn: "", titleFr: "", validation: { required: false } },
              },
              {
                id: 2,
                type: FormElementTypes.checkbox,
                properties: {
                  titleEn: "Department",
                  titleFr: "Ministère",
                  validation: { required: false },
                },
              },
              {
                id: 3,
                type: FormElementTypes.numberInput,
                properties: {
                  titleEn: "Amount",
                  titleFr: "Montant",
                  validation: { required: false },
                },
              },
            ],
          },
        },
      },
      "en"
    );

    expect(
      (section.values as Array<{ values: Array<{ label: string; values: unknown }> }>)[0].values
    ).toEqual([
      expect.objectContaining({ label: "Department", values: ["Finance"] }),
      expect.objectContaining({ label: "Amount", values: "20" }),
    ]);
  });
});
