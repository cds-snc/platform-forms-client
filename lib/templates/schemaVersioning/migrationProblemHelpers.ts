import isEqual from "lodash.isequal";
import { type TemplateValidationProblem } from "@lib/utils/form-builder/validate";

export type ProblemElement = {
  type?: string;
  properties?: {
    titleEn?: string;
    titleFr?: string;
    choices?: unknown[];
    subElements?: ProblemElement[];
  };
};

type Localized = { en?: unknown; fr?: unknown };

/** Resolves the (sub)element a problem path such as `elements[0].properties.subElements.1` points to. */
export const getProblemElement = <T extends ProblemElement>(
  elements: readonly T[],
  path?: string
): T | undefined => {
  if (typeof path !== "string") return undefined;
  const index = path.match(/^elements(?:\[(\d+)\]|\.(\d+))/);
  if (!index) return undefined;
  let element: ProblemElement | undefined = elements[Number(index[1] ?? index[2])];
  for (const match of path.matchAll(/\.properties\.subElements(?:\[(\d+)\]|\.(\d+))/g)) {
    element = element?.properties?.subElements?.[Number(match[1] ?? match[2])];
  }
  return element as T | undefined;
};

/** The property a problem refers to, including the missing property for `required`. */
export const getProblemField = (problem: TemplateValidationProblem): string | undefined =>
  typeof problem.path === "string" ? problem.path.split(".").at(-1) : undefined;

export const isDuplicateChoicesProblem = (problem: TemplateValidationProblem) =>
  ["uniqueItems", "uniqueChoiceLabels"].includes(problem.name) &&
  typeof problem.path === "string" &&
  problem.path.endsWith(".choices");

export const isNextActionProblem = (problem: TemplateValidationProblem) =>
  typeof problem.path === "string" &&
  problem.path.startsWith("groups.") &&
  problem.path.endsWith(".nextAction");

export const getNextActionGroupId = (problem: TemplateValidationProblem) =>
  isNextActionProblem(problem)
    ? problem.path.slice("groups.".length, -".nextAction".length)
    : undefined;

/** Duplicate objects or non-empty labels within either language (or the selected language). */
export const getDuplicateChoiceIndexes = (
  choices: unknown[] | undefined,
  language?: "en" | "fr"
): number[] =>
  (choices ?? []).flatMap((choice, index, all) =>
    all.some((other, otherIndex) => {
      if (otherIndex === index) return false;
      if (isEqual(choice, other)) return true;
      if (
        typeof choice !== "object" ||
        choice === null ||
        typeof other !== "object" ||
        other === null
      ) {
        return false;
      }
      return (language ? [language] : ["en", "fr"]).some((lang) => {
        const label: unknown = Reflect.get(choice, lang);
        return typeof label === "string" && label !== "" && label === Reflect.get(other, lang);
      });
    })
      ? [index]
      : []
  );

/** Picks the value for `language`, falling back to the other language. */
export const getLocalizedLabel = (value: unknown, language: string): string | undefined => {
  if (typeof value !== "object" || value === null) {
    return typeof value === "string" && value ? value : undefined;
  }
  const { en, fr } = value as Localized;
  const [primary, fallback] = language === "fr" ? [fr, en] : [en, fr];
  return [primary, fallback].find((label): label is string => typeof label === "string" && !!label);
};
