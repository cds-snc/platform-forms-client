/**
 * @vitest-environment jsdom
 */
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FormElement, NextActionRule } from "@gcforms/types";
import { ensureChoiceId } from "@gcforms/core";

vi.mock("@gcforms/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@gcforms/core")>();
  return { ...actual, ensureChoiceId: vi.fn(actual.ensureChoiceId) };
});

const mocks = vi.hoisted(() => ({
  setGroupNextAction: vi.fn(),
  saveDraftIfNeeded: vi.fn(),
  setChangeKey: vi.fn(),
  redraw: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  item: {
    id: 6,
    type: "radio",
    properties: {
      titleEn: "Outside activities?",
      titleFr: "",
      choices: [
        { en: "Yes", fr: "Oui" },
        { en: "No", fr: "Non" },
      ],
    },
  } satisfies FormElement,
  groups: {
    source: {
      name: "Source",
      titleEn: "Source",
      titleFr: "",
      elements: ["6"],
    },
    destination: {
      name: "Destination",
      titleEn: "Destination",
      titleFr: "",
      elements: [],
      nextAction: "review",
    },
  },
}));

vi.mock("@lib/store/useTemplateStore", () => ({
  useTemplateStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      translationLanguagePriority: "en",
      localizeField: () => "titleEn",
      form: { groups: mocks.groups },
      setChangeKey: mocks.setChangeKey,
    }),
}));

vi.mock("@lib/groups/useGroupStore", () => ({
  useGroupStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      id: "source",
      getElement: (id: number) => (id === mocks.item.id ? mocks.item : undefined),
      findParentGroup: () => ({ index: "source" }),
      getGroups: () => mocks.groups,
      setGroupNextAction: mocks.setGroupNextAction,
    }),
}));

vi.mock("@formBuilder/[id]/edit/logic/components/flow/provider/FlowRefProvider", () => ({
  useFlowRef: () => ({ flow: { current: { redraw: mocks.redraw } } }),
}));

vi.mock("@lib/hooks/form-builder/useTemplateContext", () => ({
  useTemplateContext: () => ({ saveDraftIfNeeded: mocks.saveDraftIfNeeded }),
}));

vi.mock("@formBuilder/components/shared/Toast", () => ({
  toast: { success: mocks.success, error: mocks.error },
}));

vi.mock("@clientComponents/globals", () => ({
  Button: ({
    theme: _theme,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { theme?: string }) => <button {...props} />,
}));

import { MultiActionSelector } from "./MultiActionSelector";

describe("MultiActionSelector incomplete rule reproduction", () => {
  afterEach(cleanup);

  const renderRules = (
    initialNextActionRules: NextActionRule[] = [{ groupId: "destination", choiceId: "6.1" }]
  ) =>
    render(
      <MultiActionSelector
        item={mocks.item}
        sectionName="Source"
        initialNextActionRules={initialNextActionRules}
        lang="en"
      />
    );

  it("prevents selecting the blank placeholder and preserves the saved rule", async () => {
    const user = userEvent.setup();
    renderRules();

    const choice = screen.getByRole("combobox", { name: "If option selected is:" });
    expect(choice).toHaveValue("6.1");
    expect(screen.getByRole("option", { name: "Select an option" })).toBeDisabled();

    await user.selectOptions(choice, "");

    expect(choice).toHaveValue("6.1");
    expect(ensureChoiceId).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.setGroupNextAction).toHaveBeenCalledWith("source", [
      { groupId: "destination", choiceId: "6.1" },
    ]);
  });

  it("rejects an empty choice event without hiding or changing the rule", async () => {
    const user = userEvent.setup();
    renderRules();

    const choice = screen.getByRole("combobox", { name: "If option selected is:" });
    fireEvent.change(choice, { target: { value: "" } });

    expect(mocks.error).toHaveBeenCalledWith("Select an option");
    expect(ensureChoiceId).not.toHaveBeenCalled();
    expect(choice).toBeVisible();
    expect(choice).toHaveValue("6.1");

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(mocks.setGroupNextAction).toHaveBeenCalledWith("source", [
      { groupId: "destination", choiceId: "6.1" },
    ]);
  });

  it("preserves a rule when another valid choice is selected", async () => {
    const user = userEvent.setup();
    renderRules();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "If option selected is:" }),
      "6.0"
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.setGroupNextAction).toHaveBeenCalledWith("source", [
      { groupId: "destination", choiceId: "6.0" },
    ]);
  });

  it("blocks saving a missing destination and saves after it is corrected", async () => {
    const user = userEvent.setup();
    renderRules([]);

    await user.click(screen.getByRole("button", { name: "Add branch" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "If option selected is:" }),
      "6.1"
    );

    const destination = screen.getByRole("combobox", { name: "Go to page" });
    expect(destination).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(destination).toHaveAttribute("aria-invalid", "true");
    expect(destination).toHaveClass("truncate", "pr-10", "border-red-default");
    expect(destination.parentElement).toHaveClass("pr-8!");
    expect(destination).toHaveAccessibleDescription("Select a destination page.");
    expect(destination).toHaveFocus();
    expect(screen.getByRole("combobox", { name: "If option selected is:" })).toHaveValue("6.1");
    expect(mocks.setGroupNextAction).not.toHaveBeenCalled();
    expect(mocks.saveDraftIfNeeded).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();

    await user.selectOptions(destination, "destination");

    expect(destination).not.toHaveAttribute("aria-invalid");
    expect(destination).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText("Select a destination page.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.setGroupNextAction).toHaveBeenCalledWith("source", [
      { groupId: "destination", choiceId: "6.1" },
    ]);
    expect(mocks.saveDraftIfNeeded).toHaveBeenCalledOnce();
    expect(mocks.success).toHaveBeenCalledOnce();
  });

  it("marks every missing destination and focuses the first one on each save attempt", async () => {
    const user = userEvent.setup();
    renderRules([
      { groupId: "", choiceId: "6.0" },
      { groupId: "", choiceId: "6.1" },
    ]);

    const destinations = screen.getAllByRole("combobox", { name: "Go to page" });
    await user.click(screen.getByRole("button", { name: "Save" }));

    for (const destination of destinations) {
      expect(destination).toHaveAccessibleDescription("Select a destination page.");
      expect(destination).toHaveAttribute("aria-invalid", "true");
    }
    expect(destinations[0]).toHaveFocus();

    await user.selectOptions(destinations[0], "destination");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(destinations[1]).toHaveFocus();
    expect(mocks.setGroupNextAction).not.toHaveBeenCalled();
    expect(mocks.saveDraftIfNeeded).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();
  });
});
