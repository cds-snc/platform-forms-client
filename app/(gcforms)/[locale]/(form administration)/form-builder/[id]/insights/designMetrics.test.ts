import { describe, expect, it } from "vitest";
import { FormElementTypes, FormProperties } from "@lib/types";
import { getFormDesignMetrics } from "./designMetrics";

const form: FormProperties = {
  titleEn: "Example",
  titleFr: "Exemple",
  layout: [1, 2, 3],
  groupsLayout: ["start", "details", "review"],
  elements: [
    {
      id: 1,
      type: FormElementTypes.textField,
      properties: {
        titleEn: "Name",
        titleFr: "Nom",
        validation: { required: true },
      },
    },
    {
      id: 2,
      type: FormElementTypes.dynamicRow,
      properties: {
        titleEn: "Items",
        titleFr: "Éléments",
        subElements: [
          {
            id: 3,
            type: FormElementTypes.fileInput,
            properties: {
              titleEn: "Document",
              titleFr: "Document",
              conditionalRules: [{ choiceId: "choice-1" }],
            },
          },
        ],
      },
    },
    {
      id: 4,
      type: FormElementTypes.richText,
      properties: {
        titleEn: "Instructions",
        titleFr: "",
      },
    },
  ],
};

describe("getFormDesignMetrics", () => {
  it("counts nested questions and form design characteristics", () => {
    expect(getFormDesignMetrics(form)).toMatchObject({
      questions: 3,
      requiredQuestions: 1,
      conditionalQuestions: 1,
      elementsWithFiles: 1,
      pages: 1,
      translatedQuestions: 3,
      elementTypes: [
        { type: "dynamicRow", count: 1 },
        { type: "fileInput", count: 1 },
        { type: "richText", count: 1 },
        { type: "textField", count: 1 },
      ],
    });
  });

  it("provides a minimum one-page design estimate for legacy forms", () => {
    const metrics = getFormDesignMetrics({ ...form, elements: [], layout: [], groupsLayout: [] });

    expect(metrics.pages).toBe(1);
    expect(metrics.questions).toBe(0);
    expect(metrics.estimatedMinutes).toEqual({ minimum: 1, maximum: 2 });
  });
});
