import { test, expect } from "@playwright/test";
import { startNewForm } from "../../helpers";

test.describe("Form builder share", () => {
  test.describe("Authenticated", () => {
    test.beforeEach(async ({ page }) => {
      await startNewForm(page);
    });

    test("Renders share flyout with name check", async ({ page }) => {
      await page.getByRole("button", { name: "Share" }).click();
      const missingNameMessage = page.locator("#share-name-required-message");
      await expect(missingNameMessage).toContainText("You must");
      await expect(missingNameMessage).toContainText("name your form");

      await missingNameMessage.getByRole("button", { name: /name your form/i }).click();
      await expect(page.locator(":focus")).toHaveAttribute("id", "fileName");
    });

    test("Renders share via email for authenticated users (no edit ,lock feature flag)", async ({
      page,
    }) => {
      await expect(page.locator("#fileName")).toHaveAttribute("placeholder", "Unnamed form file");

      await page.fill("#fileName", "Cypress Share Test Form");
      await expect(page.locator("#fileName")).toHaveValue("Cypress Share Test Form");

      // Open the Share popover, then use the "Share form file" action
      await page.getByRole("button", { name: "Share" }).click();
      await expect(page.getByRole("button", { name: "Share form file" })).toBeAttached();

      await page.getByRole("button", { name: "Share form file" }).click();
      await expect(page.locator("dialog label")).toContainText("Email address");

      await page.getByTestId("close-dialog").click();
    });
  });

  test.describe("UnAuthenticated", () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test("Redirects unauthenticated users away from builder and preview routes", async ({
      page,
    }) => {
      await page.goto("/form-builder");
      await expect(page).toHaveURL(/\/auth\/login$/);

      await page.goto("/form-builder/example-form/edit");
      await expect(page).toHaveURL(/\/auth\/login$/);

      await page.goto("/form-builder/example-form/preview");
      await expect(page).toHaveURL(/\/auth\/login$/);
    });
  });
});
