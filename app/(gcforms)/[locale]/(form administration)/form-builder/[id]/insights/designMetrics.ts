import { FormElement, FormElementTypes, FormProperties } from "@lib/types";

export type ElementTypeCount = {
  type: string;
  count: number;
};

export type FormDesignMetrics = {
  questions: number;
  requiredQuestions: number;
  conditionalQuestions: number;
  elementsWithFiles: number;
  pages: number;
  translatedQuestions: number;
  elementTypes: ElementTypeCount[];
  estimatedMinutes: {
    minimum: number;
    maximum: number;
  };
};

const flattenElements = (elements: FormElement[]): FormElement[] =>
  elements.flatMap((element) => [
    element,
    ...flattenElements(element.properties.subElements ?? []),
  ]);

export const getFormDesignMetrics = (form: FormProperties): FormDesignMetrics => {
  const elements = flattenElements(form.elements);
  const questions = elements.filter((element) => element.type !== FormElementTypes.richText);
  const translatedQuestions = questions.filter(
    (element) =>
      element.properties.titleEn.trim().length > 0 && element.properties.titleFr.trim().length > 0
  ).length;

  const counts = new Map<string, number>();
  elements.forEach((element) => {
    counts.set(element.type, (counts.get(element.type) ?? 0) + 1);
  });

  const elementTypes = [...counts]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));

  const estimatedSeconds = questions.reduce((total, element) => {
    if (element.type === FormElementTypes.fileInput) return total + 60;
    if (
      element.type === FormElementTypes.textArea ||
      element.type === FormElementTypes.dynamicRow
    ) {
      return total + 45;
    }
    return total + 20;
  }, 0);

  const averageMinutes = estimatedSeconds / 60;

  return {
    questions: questions.length,
    requiredQuestions: questions.filter((element) => element.properties.validation?.required)
      .length,
    conditionalQuestions: questions.filter(
      (element) => (element.properties.conditionalRules?.length ?? 0) > 0
    ).length,
    elementsWithFiles: questions.filter((element) => element.type === FormElementTypes.fileInput)
      .length,
    pages: Math.max(
      1,
      form.groupsLayout?.filter((id) => id !== "start" && id !== "review" && id !== "end").length ??
        1
    ),
    translatedQuestions,
    elementTypes,
    estimatedMinutes: {
      minimum: Math.max(1, Math.floor(averageMinutes)),
      maximum: Math.max(2, Math.ceil(averageMinutes * 1.25)),
    },
  };
};
