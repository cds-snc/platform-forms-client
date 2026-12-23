import { describe, expect, it } from "vitest";
import navigationFocus from "../../../__fixtures__/navigationFocus.json";
import { FormProperties } from "@lib/types";
import { formatTemplateValidationProblemsForLog, validateTemplate } from "./validate";

describe("validateTemplate", () => {
  it("preserves a named-group regex during repeated validation", () => {
    const template = structuredClone(navigationFocus) as FormProperties;
    template.schemaVersion = 2;
    template.elements = [
      {
        id: 1,
        type: "textField",
        properties: {
          titleEn: "<Digits>",
          titleFr: "Chiffres",
          validation: { required: false, type: "custom", regex: "^(?<digits>\\d+)$" },
        },
      },
    ];

    expect(validateTemplate(template).valid).toBe(true);
    expect(validateTemplate(template).valid).toBe(true);
    expect(template.elements[0].properties.validation?.regex).toBe("^(?<digits>\\d+)$");
    expect(template.elements[0].properties.titleEn).toBe("< Digits >");
  });

  it.each(["[", "^(a+)+$"])(
    "includes the rejected regex and element index in the save log problems: %s",
    (regex) => {
      const template = structuredClone(navigationFocus) as FormProperties;
      template.schemaVersion = 2;
      template.elements = [
        {
          id: 1,
          type: "textField",
          properties: {
            titleEn: "Question",
            titleFr: "Question",
            validation: { required: false, type: "custom", regex },
          },
        },
      ];

      const result = validateTemplate(template);
      expect(result.errors).toEqual([{ message: "startErrorInvalidCustomRegex" }]);
      expect(formatTemplateValidationProblemsForLog(result.problems)).toEqual([
        {
          path: "",
          code: "template",
          message: "startErrorInvalidCustomRegex",
          value: regex,
          elementIndex: 0,
        },
      ]);
    }
  );

  it.each([false, true])(
    "reports French-only duplicate choices with actionable paths and clears them after a fix (nested: %s)",
    (nested) => {
      const template = structuredClone(navigationFocus) as FormProperties;
      template.schemaVersion = 2;
      const element: FormProperties["elements"][number] = {
        id: 1,
        type: "checkbox",
        properties: {
          titleEn: "test",
          titleFr: "testtest",
          validation: { required: false },
          choices: [
            { en: "test", fr: "test" },
            { en: "test2", fr: "test" },
          ],
        },
      };
      template.elements = nested
        ? [
            {
              id: 2,
              type: "dynamicRow",
              properties: {
                titleEn: "Repeating set",
                titleFr: "Repeating set",
                validation: { required: false },
                dynamicRow: {
                  rowTitleEn: "Row",
                  rowTitleFr: "Row",
                  addButtonTextEn: "Add",
                  addButtonTextFr: "Add",
                  removeButtonTextEn: "Remove",
                  removeButtonTextFr: "Remove",
                },
                subElements: [element],
              },
            },
          ]
        : [element];
      const path = `elements.0.properties.${nested ? "subElements.0.properties." : ""}choices`;
      expect(validateTemplate(template)).toMatchObject({
        valid: false,
        errors: [{ property: path, message: "formInvalidProperty" }],
        problems: [
          {
            path,
            name: "uniqueChoiceLabels",
            message: "contains duplicate choice labels",
          },
        ],
      });
      element.properties.choices![1].fr = "test2";
      expect(validateTemplate(template).valid).toBe(true);
    }
  );

  it("reports a missing property once when both the schema and a conditional require it", () => {
    const template = structuredClone(navigationFocus) as FormProperties;
    template.schemaVersion = 2;
    delete template.groups;

    const result = validateTemplate(template);
    expect(result.valid).toBe(false);
    expect(result.problems.filter(({ path }) => path === "groups")).toEqual([
      { path: "groups", name: "required", message: 'requires property "groups"' },
    ]);
    expect(result.errors.filter(({ property }) => property === "groups")).toEqual([
      { property: "groups", message: "formMissingProperty" },
    ]);
  });

  it.each([
    { language: "en", nested: false },
    { language: "fr", nested: false },
    { language: "en", nested: true },
    { language: "fr", nested: true },
  ])(
    "includes missing $language choice properties in paths (nested: $nested)",
    ({ language, nested }) => {
      const template = structuredClone(navigationFocus) as FormProperties;
      template.schemaVersion = 2;
      const choice = { en: "Yes", fr: "Oui" };
      Reflect.deleteProperty(choice, language);
      const element: FormProperties["elements"][number] = {
        id: 901,
        type: "dropdown",
        properties: {
          titleEn: "Question",
          titleFr: "Question",
          validation: { required: false },
          choices: [choice],
        },
      };
      template.elements = nested
        ? [
            {
              id: 902,
              type: "dynamicRow",
              properties: { titleEn: "Group", titleFr: "Group", subElements: [element] },
            },
          ]
        : [element];
      const parentPath = `elements.0.properties.${nested ? "subElements.0.properties." : ""}choices.0`;
      const result = validateTemplate(template);
      expect(result.problems.filter(({ name }) => name === "required")).toContainEqual(
        expect.objectContaining({ name: "required", path: `${parentPath}.${language}` })
      );
      expect(result.problems).not.toContainEqual(
        expect.objectContaining({ name: "required", path: parentPath })
      );
      expect(result.errors).toContainEqual({
        property: `${parentPath}.${language}`,
        message: "formMissingProperty",
      });
    }
  );

  it("requires groups and groupsLayout to be provided together", () => {
    const templateWithGroupsOnly = JSON.parse(JSON.stringify(navigationFocus)) as FormProperties;
    delete templateWithGroupsOnly.groupsLayout;

    const templateWithGroupsLayoutOnly = JSON.parse(
      JSON.stringify(navigationFocus)
    ) as FormProperties;
    delete templateWithGroupsLayoutOnly.groups;

    expect(validateTemplate(templateWithGroupsOnly).errors).toContainEqual({
      property: "groupsLayout",
      message: "formMissingProperty",
    });
    expect(validateTemplate(templateWithGroupsLayoutOnly).errors).toContainEqual({
      property: "groups",
      message: "formMissingProperty",
    });
  });

  it("reports full paths for invalid grouped navigation", () => {
    const invalidTemplate = JSON.parse(JSON.stringify(navigationFocus)) as FormProperties;
    delete invalidTemplate.groups?.review.nextAction;
    invalidTemplate.groups!.end.nextAction = "review";

    expect(validateTemplate(invalidTemplate).errors).toEqual([
      { property: "groups.review.nextAction", message: "formMissingProperty" },
      { property: "groups.end.nextAction", message: "formInvalidProperty" },
    ]);
  });

  it("reports an empty next action as a navigation problem", () => {
    const invalidTemplate = JSON.parse(JSON.stringify(navigationFocus)) as FormProperties;
    invalidTemplate.groups!.start.nextAction = "";

    const result = validateTemplate(invalidTemplate);

    expect(result.problems).toContainEqual(
      expect.objectContaining({
        path: "groups.start.nextAction",
        name: "minLength",
      })
    );
    expect(result.errors).toContainEqual({
      property: "groups.start.nextAction",
      message: "formInvalidProperty",
    });
  });

  // it("reports each invalid property once", () => {
  //   const invalidTemplate = JSON.parse(JSON.stringify(navigationFocus)) as FormProperties;
  //   invalidTemplate.groups!["exit-page"] = {
  //     name: "Exit page",
  //     titleEn: "Exit page",
  //     titleFr: "Page de sortie",
  //     elements: [],
  //     nextAction: "exit",
  //     exitUrlEn: "not-a-url",
  //     exitUrlFr: "",
  //   };

  //   expect(validateTemplate(invalidTemplate).errors).toEqual([
  //     { property: "groups.exit-page.exitUrlEn", message: "formInvalidProperty" },
  //     { property: "groups.exit-page.exitUrlFr", message: "formInvalidProperty" },
  //   ]);
  // });

  it("reports navigation cycles", () => {
    const cyclicTemplate = JSON.parse(JSON.stringify(navigationFocus)) as FormProperties;
    const firstPageId = cyclicTemplate.groupsLayout?.[0];
    cyclicTemplate.groups![firstPageId!].nextAction = "start";

    expect(validateTemplate(cyclicTemplate).errors).toContainEqual({
      message: "startErrorNavigationCycle",
    });
  });

  it("reports unsupported template schema versions as validation errors", () => {
    const template = JSON.parse(JSON.stringify(navigationFocus)) as FormProperties;
    template.schemaVersion = 3;

    expect(validateTemplate(template)).toMatchObject({
      valid: false,
      errors: [{ property: "schemaVersion", message: "formInvalidProperty" }],
    });
  });

  it("reports strict element failures from oneOf schemas", () => {
    const invalidTemplate = JSON.parse(JSON.stringify(navigationFocus)) as FormProperties;
    const elementId = Math.max(...invalidTemplate.elements.map(({ id }) => id)) + 1;
    const elementIndex = invalidTemplate.elements.length;
    invalidTemplate.schemaVersion = 2;
    invalidTemplate.elements.push({
      id: elementId,
      type: "richText",
      properties: {
        questionId: "strict-rich-text",
        validation: { required: false },
        choices: [{ en: "", fr: "" }],
      },
    } as FormProperties["elements"][number]);
    invalidTemplate.layout.push(elementId);
    invalidTemplate.groups!.start.elements.push(String(elementId));

    const result = validateTemplate(invalidTemplate);

    expect(result.valid).toBe(false);
    expect(result.errors).toContainEqual({
      property: `elements.${elementIndex}.properties.choices`,
      message: "formInvalidProperty",
    });
    expect(result.problems).toContainEqual(
      expect.objectContaining({
        path: `elements.${elementIndex}.properties.choices`,
        name: "pattern",
      })
    );
  });

  it("reports duplicate choices in V2 drafts with actionable paths and clears them after a fix", () => {
    const template = structuredClone(navigationFocus) as FormProperties;
    template.schemaVersion = 2;
    template.elements = [
      {
        id: 1,
        type: "dropdown",
        properties: {
          titleEn: "Province",
          titleFr: "Province",
          validation: { required: false },
          choices: [
            { en: "Ontario", fr: "Ontario" },
            { en: "Ontario", fr: "Ontario" },
          ],
        },
      },
    ];
    expect(validateTemplate(template).problems).toContainEqual(
      expect.objectContaining({
        path: "elements.0.properties.choices",
        name: "uniqueChoiceLabels",
      })
    );
    template.elements[0].properties.choices!.pop();
    expect(validateTemplate(template).problems).not.toContainEqual(
      expect.objectContaining({ name: "uniqueChoiceLabels" })
    );
  });

  it("resolves validation failures within repeating-set questions", () => {
    const template = structuredClone(navigationFocus) as FormProperties;
    template.schemaVersion = 2;
    template.elements = [
      {
        id: 1,
        type: "dynamicRow",
        properties: {
          titleEn: "Repeating set",
          titleFr: "Ensemble",
          subElements: [
            {
              id: 2,
              type: "dropdown",
              properties: {
                titleEn: "Nested question",
                titleFr: "Question",
                choices: [
                  { en: "A", fr: "A" },
                  { en: "A", fr: "A" },
                ],
                validation: { required: false },
              },
            },
          ],
        },
      },
    ];

    expect(validateTemplate(template).problems).toContainEqual(
      expect.objectContaining({
        path: "elements.0.properties.subElements.0.properties.choices",
        name: "uniqueChoiceLabels",
      })
    );
    expect(validateTemplate(template).errors).toContainEqual({
      property: "elements.0.properties.subElements.0.properties.choices",
      message: "formInvalidProperty",
    });
  });
});
