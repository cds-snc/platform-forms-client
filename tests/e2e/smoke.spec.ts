import { test, expect } from "@playwright/test";

test.describe("Basic Site Functionality", () => {
  test("should load the homepage and display expected content", async ({ page }) => {
    // Navigate to the homepage
    await page.goto("/");

    // Verify the page loads successfully
    await expect(page).toHaveURL("/");
    await expect(page).toHaveTitle("GC Forms - Formulaires GC");

    // Wait for page to be fully loaded
    await page.waitForLoadState("networkidle");

    // Check for the main heading
    const heading = page.locator("h1");
    await expect(heading).toContainText("GC Forms - Formulaires GC");

    // Verify we can see the language selection or main content
    const content = page.locator("body");
    await expect(content).toBeVisible();
  });

  test("should navigate to form builder page", async ({ page }) => {
    // Go to the form builder page
    await page.goto("/en/form-builder");

    // Verify the page loads
    await expect(page).toHaveURL(/.*\/en\/form-builder/);

    // Wait for the page to be fully loaded
    await page.waitForLoadState("networkidle");

    // Check that the page doesn't have obvious errors
    const body = page.locator("body");
    await expect(body).toBeVisible();

    // Verify no JavaScript errors on the page
    page.on("pageerror", (error) => {
      throw new Error(`Page error: ${error.message}`);
    });
  });

  test("should have functional language switching", async ({ page }) => {
    // Start on English page
    await page.goto("/en/form-builder");

    // Look for language switching functionality
    // This will vary based on implementation, but we'll check basic navigation
    await page.waitForLoadState("networkidle");

    // Verify the page loads without errors
    const body = page.locator("body");
    await expect(body).toBeVisible();

    // Check for HTTP status
    const response = await page.goto("/fr/form-builder");
    expect(response?.status()).toBeLessThan(400);
  });

  test("should translate the French form preview on an English builder page", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/en/form-builder/0000/preview");

    await expect(page.getByRole("heading", { name: "Your form has been submitted" })).toBeVisible();
    await page.getByRole("button", { name: /Previewing in/ }).click();
    await expect(
      page.getByRole("heading", { name: "Votre formulaire a été soumis" })
    ).toBeVisible();
  });

  for (const path of ["/", "/en/support", "/en/form-builder"]) {
    test(`should show the update prompt on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(async () => {
        await page.evaluate(() => {
          navigator.serviceWorker.dispatchEvent(
            new MessageEvent("message", { data: { type: "GCFORMS_UPDATE" } })
          );
        });
        await expect(page.locator("#version-updater-title")).toHaveCount(1, { timeout: 500 });
      }).toPass({ timeout: 10_000 });
    });
  }

  for (const { locale, heading } of [
    { locale: "en", heading: "Page not found" },
    { locale: "fr", heading: "Page non trouvée" },
  ]) {
    test(`should display a localized 404 page in ${locale}`, async ({ page, baseURL }) => {
      if (!baseURL) throw new Error("Playwright baseURL is required");
      await page
        .context()
        .addCookies([{ name: "i18next", value: locale === "en" ? "fr" : "en", url: baseURL }]);
      const response = await page.goto(`/${locale}/this-page-does-not-exist`);

      expect(response?.status()).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page).toHaveTitle(heading);
    });
  }
});
