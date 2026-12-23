import { beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { AddElementButton } from "@formBuilder/[id]/edit/components/elements/element-dialog/AddElementButton";
import { render } from "../testUtils";
import { setupFonts } from "../../helpers/setupFonts";

import "@root/styles/app.css";

const openCommandMenu = vi.hoisted(() => vi.fn());

vi.mock("@formBuilder/[id]/edit/components/EditorCommandMenu", () => ({
  openEditorCommandMenu: openCommandMenu,
}));

describe("<AddElementButton />", () => {
  beforeAll(() => {
    setupFonts();
  });

  beforeEach(() => openCommandMenu.mockClear());

  it("opens the editor command menu", async () => {
    await render(<AddElementButton />);

    const addButton = page.getByTestId("add-element");
    await expect.element(addButton).toBeVisible();

    await addButton.click();
    expect(openCommandMenu).not.toHaveBeenCalled();
    await userEvent.type(addButton.element(), "/");

    expect(openCommandMenu).toHaveBeenCalledOnce();
    expect(openCommandMenu.mock.calls[0][0]).toMatchObject({
      anchor: addButton.element(),
      filterElements: undefined,
      handleAdd: undefined,
    });
  });
});
