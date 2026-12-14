/**
 * @vitest-environment jsdom
 */
import React from "react";
import { render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

import { QuestionSelector, useQuestionSelector } from "./QuestionSelector";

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

describe("QuestionSelector", () => {
  it.each(["{Enter}", " "])(
    "labels the selected question's change action and opens search with %s",
    async (key) => {
      const user = userEvent.setup();
      const onResult = vi.fn();

      render(<QuestionSelector initialValue="2" onResult={onResult} />);

      const button = screen.getByRole("button", { name: "Full name Start Change question" });
      expect(within(button).getByText("Change")).toBeVisible();

      await user.tab();

      expect(button).toHaveFocus();
      expect(screen.queryByPlaceholderText("Search questions")).not.toBeInTheDocument();

      await user.keyboard(key);

      const input = screen.getByRole("combobox", { name: "Find a question" });
      expect(input).toBeVisible();
      expect(input).toHaveFocus();

      await user.type(input, "Page instructions");
      await user.keyboard("{ArrowDown}{Enter}");

      expect(onResult).toHaveBeenCalledWith(
        expect.objectContaining({ element: mocks.elements[0] })
      );
      expect(
        screen.getByRole("button", { name: "Page instructions Start Change question" })
      ).toHaveFocus();
    }
  );

  it("uses the search prompt without a change action when no question is selected", () => {
    render(<QuestionSelector />);

    expect(screen.getByRole("button", { name: "Search questions" })).toBeVisible();
    expect(screen.queryByText("Change")).not.toBeInTheDocument();
  });
});
