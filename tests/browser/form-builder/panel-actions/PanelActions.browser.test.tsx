import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { PanelActions } from "@formBuilder/[id]/edit/components/PanelActions";
import { FormElementTypes } from "@lib/types";
import { render } from "../testUtils";
import { setupFonts } from "../../helpers/setupFonts";

import "@root/styles/app.css";

const openCommandMenu = vi.hoisted(() => vi.fn());

vi.mock("@formBuilder/[id]/edit/components/EditorCommandMenu", () => ({
  openEditorCommandMenu: openCommandMenu,
}));

describe("<PanelActions />", () => {
  beforeAll(() => {
    setupFonts();
  });

  beforeEach(() => {
    openCommandMenu.mockClear();
  });

  const item = {
    id: 1,
    type: FormElementTypes.textField,
    properties: {
      subElements: [],
      choices: [{ en: "", fr: "" }],
      titleEn: "Short answer",
      titleFr: "",
      validation: { required: false },
      descriptionEn: "",
      descriptionFr: "",
      placeholderEn: "",
      placeholderFr: "",
    },
    index: 0,
    questionNumber: 0,
  };

  it("replaces the top-level action rail with the add command trigger", async () => {
    await render(
      <div className="relative">
        <PanelActions
          item={item}
          isFirstItem={false}
          isLastItem={false}
          totalItems={1}
          handleAdd={vi.fn()}
          handleRemove={vi.fn()}
          handleMoveUp={vi.fn()}
          handleMoveDown={vi.fn()}
          handleDuplicate={vi.fn()}
        />
      </div>
    );

    await expect.element(page.getByTestId("add-element")).toBeVisible();
    await expect.element(page.getByTestId("moveUp")).not.toBeInTheDocument();
    await expect.element(page.getByTestId("moveDown")).not.toBeInTheDocument();
    await expect.element(page.getByTestId("duplicate")).not.toBeInTheDocument();
    await expect.element(page.getByTestId("remove")).not.toBeInTheDocument();
    await expect.element(page.getByTestId("more")).not.toBeInTheDocument();

    const commandInput = page.getByTestId("add-element");
    await commandInput.click();
    expect(openCommandMenu).not.toHaveBeenCalled();
    await userEvent.type(commandInput.element(), "/");
    expect(openCommandMenu).toHaveBeenCalledOnce();
  });

  it("keeps action controls for nested dynamic-row elements", async () => {
    await render(
      <PanelActions
        item={item}
        isFirstItem={false}
        isLastItem={false}
        totalItems={1}
        isSubPanel
        handleAdd={vi.fn()}
        handleRemove={vi.fn()}
        handleMoveUp={vi.fn()}
        handleMoveDown={vi.fn()}
        handleDuplicate={vi.fn()}
      />
    );

    await expect.element(page.getByRole("toolbar", { name: "Element actions" })).toBeVisible();
    await expect.element(page.getByTestId("removeFromSet")).toBeVisible();
    await expect.element(page.getByTestId("addToSet")).toBeVisible();
  });
});
