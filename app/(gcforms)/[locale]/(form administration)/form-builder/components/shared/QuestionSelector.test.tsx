/**
 * @vitest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  elements: [
    {
      id: 1,
      type: "richText",
      properties: {
        titleEn: "",
        titleFr: "",
        descriptionEn: "Page instructions",
        descriptionFr: "",
      },
    },
    {
      id: 2,
      type: "text",
      properties: {
        titleEn: "Full name",
        titleFr: "Nom complet",
        descriptionEn: "",
        descriptionFr: "",
      },
    },
  ],
}));

vi.mock("@i18n/client", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@lib/store/useTemplateStore", () => ({
  useTemplateStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      localizeField: (field: string) => (field === "title" ? "titleEn" : "descriptionEn"),
      translationLanguagePriority: "en",
      form: { elements: mocks.elements },
      changeKey: "test",
    }),
}));

vi.mock("@lib/groups/useGroupStore", () => ({
  useGroupStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      getGroups: () => ({ start: { name: "Start", elements: ["1", "2"] } }),
      getElement: (id: number) => mocks.elements.find((element) => element.id === id),
    }),
}));

import { useQuestionSelector } from "./QuestionSelector";

describe("useQuestionSelector", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("includes page text using its description as the result label", () => {
    const { result } = renderHook(() => useQuestionSelector());

    expect(result.current.searchResults.map((item) => item.label)).toEqual([
      "Page instructions",
      "Full name",
    ]);
  });
});
