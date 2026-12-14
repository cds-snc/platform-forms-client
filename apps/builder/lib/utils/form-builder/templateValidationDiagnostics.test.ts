import { describe, expect, it } from "vitest";
import navigationFocus from "@root/__fixtures__/navigationFocus.json";
import { type FormProperties } from "@lib/types";
import { createTemplateValidationDiagnostics } from "./templateValidationDiagnostics";

describe("createTemplateValidationDiagnostics", () => {
  it("includes the current template and validation details without responses or error messages", () => {
    const template = structuredClone(navigationFocus) as FormProperties;
    template.schemaVersion = 2;
    template.titleEn = "Current draft title";

    const diagnostics = createTemplateValidationDiagnostics({
      formId: "form-123",
      template,
      problems: [
        {
          path: "elements.17.properties.validation",
          name: "not",
          message: "contains duplicate item in confidential question",
        },
      ],
    });

    expect(diagnostics).toMatchObject({
      diagnosticsVersion: 1,
      formId: "form-123",
      schemaVersion: 2,
      template,
      problems: [
        {
          path: "elements.17.properties.validation",
          code: "not",
        },
      ],
    });
    expect(Date.parse(diagnostics.generatedAt)).not.toBeNaN();

    const json = JSON.stringify(diagnostics);
    expect(json).not.toContain("contains duplicate item");
    expect(json).toContain("Current draft title");
    expect(json).not.toContain('"responses"');
  });
});
