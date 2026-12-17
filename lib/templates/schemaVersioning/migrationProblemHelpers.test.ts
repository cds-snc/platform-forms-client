import { describe, expect, it } from "vitest";
import {
  getDuplicateChoiceIndexes,
  getNextActionGroupId,
  getLocalizedLabel,
  getProblemElement,
  getProblemField,
  isDuplicateChoicesProblem,
  isNextActionProblem,
} from "./migrationProblemHelpers";

const problem = (path: string, name = "uniqueItems", message = "contains duplicate item") => ({
  path,
  name,
  message,
  fromVersion: 1,
});

describe("migrationProblemHelpers", () => {
  const child = { properties: { titleEn: "Child" } };
  const elements = [
    { properties: { titleEn: "First" } },
    { properties: { titleEn: "Parent", subElements: [{ properties: {} }, child] } },
  ];

  it.each([
    "elements[1].properties.subElements[1].properties.choices",
    "elements.1.properties.subElements.1.properties.choices",
  ])("resolves nested elements from %s", (path) => {
    expect(getProblemElement(elements, path)).toBe(child);
  });

  it("returns undefined for paths outside elements", () => {
    expect(getProblemElement(elements, "titleEn")).toBeUndefined();
    expect(getProblemElement(elements, "elements[5].properties")).toBeUndefined();
    expect(getProblemElement(elements, undefined)).toBeUndefined();
  });

  it("reads the missing property for required problems and the last segment otherwise", () => {
    const problemWithoutPath = problem("");
    Reflect.set(problemWithoutPath, "path", undefined);
    expect(
      getProblemField(problem("elements[0].properties.titleEn", "required", "Missing title"))
    ).toBe("titleEn");
    expect(getProblemField(problem("elements[0].properties.choices"))).toBe("choices");
    expect(getProblemField(problemWithoutPath)).toBeUndefined();
    expect(isDuplicateChoicesProblem(problemWithoutPath)).toBe(false);
  });

  it("detects duplicate choice problems and the duplicated indexes", () => {
    expect(isDuplicateChoicesProblem(problem("elements[0].properties.choices"))).toBe(true);
    expect(isDuplicateChoicesProblem(problem("elements[0].properties.conditionalRules"))).toBe(
      false
    );
    expect(
      getDuplicateChoiceIndexes([
        { en: "a", fr: "a" },
        { en: "b", fr: "b" },
        { fr: "a", en: "a" },
      ])
    ).toEqual([0, 2]);
    expect(getDuplicateChoiceIndexes(undefined)).toEqual([]);
  });

  it("detects next action problems and resolves their group IDs", () => {
    expect(isNextActionProblem(problem("groups.start.nextAction", "minLength"))).toBe(true);
    expect(getNextActionGroupId(problem("groups.start.nextAction", "minLength"))).toBe("start");
    expect(isNextActionProblem(problem("groups.start.name", "minLength"))).toBe(false);
    expect(getNextActionGroupId(problem("groups.start.name", "minLength"))).toBeUndefined();
  });

  it("falls back to the other language for labels", () => {
    expect(getLocalizedLabel({ en: "Yes", fr: "Oui" }, "fr")).toBe("Oui");
    expect(getLocalizedLabel({ en: "Yes", fr: "" }, "fr")).toBe("Yes");
    expect(getLocalizedLabel({ fr: "Oui" }, "en")).toBe("Oui");
    expect(getLocalizedLabel("plain", "en")).toBe("plain");
    expect(getLocalizedLabel(undefined, "en")).toBeUndefined();
  });

  it("finds duplicates per language without confusing empty or cross-language labels", () => {
    const choices = [
      { en: "A", fr: "X" },
      { en: "B", fr: "X" },
      { en: "A", fr: "Y" },
      { en: "X", fr: "" },
      { en: "Y", fr: "" },
    ];
    expect(getDuplicateChoiceIndexes(choices)).toEqual([0, 1, 2]);
    expect(getDuplicateChoiceIndexes(choices, "en")).toEqual([0, 2]);
    expect(getDuplicateChoiceIndexes(choices, "fr")).toEqual([0, 1]);
    expect(
      isDuplicateChoicesProblem(problem("elements.0.properties.choices", "uniqueChoiceLabels"))
    ).toBe(true);
  });
});
