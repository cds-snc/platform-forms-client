import { test, expect, type Page } from "@playwright/test";

test.describe.serial("Test FormBuilder Add Elements", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const openPreview = async (page: Page) => {
    await page.getByTestId("preview").click();
    await page.waitForURL(/\/en\/form-builder\/0000\/preview/);
    await expect(page.getByTestId("preview-container")).toBeVisible();
    await expect(page.locator(".react-loading-skeleton")).toHaveCount(0);
  };

  const openCommandMenu = async (page: Page) => {
    await page.getByTestId("add-element").last().press("/");
  };

  const closeElementEditor = async (page: Page) => {
    const done = page.getByRole("button", { name: "Done editing" });
    if (await done.isVisible()) await done.click();
  };

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 }); // macbook-15 equivalent

    // Only navigate if we're not already on the form builder edit page
    if (!page.url().includes("/form-builder/0000/edit")) {
      await page.goto("/en/form-builder/0000/edit");
      await page.waitForLoadState("networkidle");
    }
  });

  test.afterEach(async ({ page }) => {
    await closeElementEditor(page);
  });

  test("Adds a Page Text element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("richText").click();
    await expect(page.getByTestId("richText")).toBeVisible();
  });

  test("Adds a Short Answer element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("textField").click();

    await expect(page.locator("#item-1")).toHaveAttribute("placeholder", "Question");
    await expect(page.locator(".example-text")).toContainText("Short answer");
  });

  test("Adds a Long Answer element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("textArea").click();

    await expect(page.locator("#item-1")).toHaveAttribute("placeholder", "Question");
    await expect(page.locator(".example-text")).toContainText("Long answer");
  });

  test("Adds a Single choice element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("radio").click();

    await expect(page.locator("#item-1")).toHaveAttribute("placeholder", "Question");
    await expect(page.locator("#item-1")).toBeFocused();
    await page.getByRole("button", { name: "Add option" }).click();
    await expect(page.locator("#item-1")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#item-1")).toHaveAccessibleDescription("Enter a question.");
    await expect(page.locator("#option--1--1")).toHaveAttribute("type", "text");
    await expect(page.locator("#option--1--1")).toHaveAttribute("placeholder", "Option 1");
    await expect(page.locator(".example-text")).toContainText("Radio buttons");
  });

  test("Adds a Multiple choice element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("checkbox").click();

    await expect(page.locator("#item-1")).toHaveAttribute("placeholder", "Question");
    await page.getByRole("button", { name: "Add option" }).click();
    await expect(page.locator("#option--1--1")).toHaveAttribute("placeholder", "Option 1");
    await expect(page.locator(".example-text")).toContainText("Checkboxes");
  });

  test("Adds a Dropdown list element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("dropdown").click();

    await expect(page.locator("#item-1")).toHaveAttribute("placeholder", "Question");
    await page.getByRole("button", { name: "Add option" }).click();
    await expect(page.locator("#option--1--1")).toHaveAttribute("placeholder", "Option 1");
    await expect(page.locator(".example-text")).toContainText("Dropdown");
  });

  test("Adds a Date element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("formattedDate").click();

    await expect(page.locator("#item-1")).toHaveAttribute("placeholder", "Question");
  });

  test("Adds a Numeric field element", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByRole("option", { name: /^number$/i }).click();

    await expect(page.locator("#item-1")).toHaveAttribute("placeholder", "Question");
    await expect(page.getByTestId("description-text")).toContainText("Enter a number");
    await expect(page.getByTestId("number")).toContainText("0123456789");

    await closeElementEditor(page);
    await openPreview(page);
    await expect(page.getByTestId("numberInput")).toHaveAttribute("inputmode", "numeric");
  });

  test("Renders attestation block", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("attestation").click();

    await page.locator("#item-1").scrollIntoViewIfNeeded();
    await expect(page.locator("#item-1")).toHaveValue("I agree to:");
    await expect(page.locator("#option--1--1")).toHaveValue("Condition 1");
    await expect(page.locator("#option--1--2")).toHaveValue("Condition 2");
    await expect(page.locator("#option--1--3")).toHaveValue("Condition 3");
    await expect(page.locator("#required-1-id")).toBeDisabled();
    await expect(page.locator("#required-1-id")).toBeChecked();

    await closeElementEditor(page);
    await openPreview(page);
    await expect(page.locator("#label-1")).toContainText("all checkboxes required");
    await expect(page.getByText("Condition 1")).toBeVisible();
    await expect(page.getByText("Condition 2")).toBeVisible();
    await expect(page.getByText("Condition 3")).toBeVisible();
  });

  test("Renders matching element description in the full-page editor", async ({ page }) => {
    // see https://github.com/cds-snc/platform-forms-client/issues/2017
    await openCommandMenu(page);

    await page.getByTestId("number").click();

    await expect(page.getByTestId("description-text")).toBeVisible();
    await expect(page.getByTestId("description-text")).toContainText("Enter a number");
    await expect(page.locator(".example-text")).toBeVisible();
    await expect(page.locator(".example-text")).toContainText("0123456789");

    await expect(page.getByTestId("description-input")).toContainText("Enter a number");
    await closeElementEditor(page);
  });

  test("Adds a Name block with autocomplete", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("name").click();

    await expect(page.getByTestId("autocomplete-1")).toContainText("Full name");

    await closeElementEditor(page);
    await openPreview(page);
    await expect(page.getByTestId("textInput")).toHaveAttribute("autocomplete", "name");
  });

  test("Adds a Name (3 fields) block with autocomplete", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("firstMiddleLastName").click();

    await expect(page.getByTestId("autocomplete-2")).toContainText("First name");
    await expect(page.getByTestId("autocomplete-3")).toContainText("Middle name");
    await expect(page.getByTestId("autocomplete-4")).toContainText("Last name");

    await closeElementEditor(page);
    await openPreview(page);

    const textInputs = page.getByTestId("textInput");
    await expect(textInputs.nth(0)).toHaveAttribute("autocomplete", "given-name");
    await expect(textInputs.nth(1)).toHaveAttribute("autocomplete", "additional-name");
    await expect(textInputs.nth(2)).toHaveAttribute("autocomplete", "family-name");
  });

  test("Adds a Contact block with autocomplete", async ({ page }) => {
    await openCommandMenu(page);

    await page.getByTestId("contact").click();

    await expect(page.getByTestId("autocomplete-2")).toContainText("Phone number");
    await expect(page.getByTestId("autocomplete-3")).toContainText("Email address");

    await closeElementEditor(page);
    await openPreview(page);

    const textInputs = page.getByTestId("textInput");
    await expect(textInputs.nth(0)).toHaveAttribute("autocomplete", "tel");
    await expect(textInputs.nth(1)).toHaveAttribute("autocomplete", "email");
  });
});
