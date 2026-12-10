/**
 * @vitest-environment jsdom
 */
import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ChoiceRule } from "@gcforms/types";

type OpenDetails = { mode: "edit"; itemId: number; optionId: string; trigger: HTMLElement };

const mocks = vi.hoisted(() => ({
  on: vi.fn<(name: string, callback: (detail: OpenDetails) => void) => void>(),
  off: vi.fn(),
  close: vi.fn(),
  focus: vi.fn(),
  updateField: vi.fn(),
  saveDraftIfNeeded: vi.fn(),
  setChangeKey: vi.fn(),
  rules: [] as ChoiceRule[],
}));

vi.mock("@lib/hooks/useCustomEvent", () => ({
  useCustomEvent: () => ({ Event: { on: mocks.on, off: mocks.off } }),
}));

vi.mock("@lib/hooks/form-builder/useTemplateContext", () => ({
  useTemplateContext: () => ({ saveDraftIfNeeded: mocks.saveDraftIfNeeded }),
}));

vi.mock("@formBuilder/components/shared/Dialog", () => ({
  useDialogRef: () => ({ current: { close: mocks.close } }),
  Dialog: ({ children, actions }: { children: React.ReactNode; actions: React.ReactNode }) => (
    <div role="dialog">
      {children}
      {actions}
    </div>
  ),
}));

vi.mock(
  "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider",
  () => ({
    useTreeRef: () => ({}),
  })
);

vi.mock("@formBuilder/[id]/edit/components/RefsContext", () => ({
  useRefsContext: () => ({ refs: { current: { 1: { focus: mocks.focus } } } }),
}));

vi.mock("@lib/store/useTemplateStore", () => {
  const source = {
    id: 1,
    index: 0,
    type: "radio",
    properties: { titleEn: "Source", titleFr: "Source", choices: [{ en: "Yes", fr: "Oui" }] },
  };
  const target = {
    id: 2,
    type: "textField",
    properties: {
      titleEn: "Target",
      titleFr: "Cible",
      conditionalRules: [{ choiceId: "1.0" }],
    },
  };

  return {
    useTemplateStore: (selector: (state: Record<string, unknown>) => unknown) =>
      selector({
        form: { elements: [source, target] },
        getFormElementWithIndexById: () => source,
        updateField: mocks.updateField,
        setChangeKey: mocks.setChangeKey,
        getId: () => "form-id",
      }),
  };
});

vi.mock("./RulesForm", () => ({
  RulesForm: ({ choiceRulesRef }: { choiceRulesRef: React.MutableRefObject<ChoiceRule[]> }) => {
    React.useEffect(() => {
      choiceRulesRef.current = mocks.rules;
    }, [choiceRulesRef]);
    return null;
  },
}));

import { RulesDialog } from "./RulesDialog";

describe("RulesDialog Save", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.saveDraftIfNeeded.mockResolvedValue({ status: "skipped" });
  });

  it.each([
    { name: "no rules", rules: [] },
    { name: "a rule", rules: [{ elementId: "2", choiceId: "1.0" }] },
  ])("closes and restores focus after saving $name", async ({ rules }) => {
    const user = userEvent.setup();
    mocks.rules = rules;

    render(
      <>
        <button>Rule trigger</button>
        <RulesDialog />
      </>
    );
    const trigger = screen.getByRole("button", { name: "Rule trigger" });
    act(() => {
      mocks.on.mock.calls[0][1]({ mode: "edit", itemId: 1, optionId: "1.0", trigger });
    });

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.updateField).toHaveBeenCalled();
    expect(mocks.saveDraftIfNeeded).toHaveBeenCalledOnce();
    expect(mocks.setChangeKey).toHaveBeenCalledWith(expect.any(String));
    expect(trigger).toHaveFocus();
    expect(mocks.focus).not.toHaveBeenCalled();
    expect(mocks.close).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
