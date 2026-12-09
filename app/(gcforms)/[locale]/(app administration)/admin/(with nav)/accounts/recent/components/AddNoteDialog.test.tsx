/**
 * @vitest-environment jsdom
 */
import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  addNote: vi.fn(),
}));

vi.mock("../actions", () => ({
  addNote: mocks.addNote,
}));

vi.mock("@formBuilder/components/shared/Dialog", () => ({
  useDialogRef: () => ({ current: { close: vi.fn() } }),
  Dialog: ({ children, actions }: { children: React.ReactNode; actions: React.ReactNode }) => (
    <div role="dialog">
      {children}
      {actions}
    </div>
  ),
}));

import { EventKeys } from "@lib/hooks/useCustomEvent";
import { AddNoteDialog } from "./AddNoteDialog";

const openFor = (userId: string) =>
  act(() => {
    document.dispatchEvent(
      new CustomEvent(EventKeys.openAddUserNoteDialog, { detail: { userId } })
    );
  });

describe("AddNoteDialog", () => {
  it("starts empty for the next account after cancelling", async () => {
    const user = userEvent.setup();
    render(<AddNoteDialog />);

    openFor("user-1");
    await user.type(screen.getByRole("textbox"), "Note for the first account");
    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    openFor("user-2");
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("starts empty for the next account after saving", async () => {
    const user = userEvent.setup();
    render(<AddNoteDialog />);

    openFor("user-1");
    await user.type(screen.getByRole("textbox"), "Note for the first account");
    await user.click(screen.getByRole("button", { name: /save/i }));
    expect(mocks.addNote).toHaveBeenCalledWith("user-1", "Note for the first account");

    openFor("user-2");
    expect(screen.getByRole("textbox")).toHaveValue("");
    await user.type(screen.getByRole("textbox"), "Second note");
    await user.click(screen.getByRole("button", { name: /save/i }));
    expect(mocks.addNote).toHaveBeenLastCalledWith("user-2", "Second note");
  });
});
