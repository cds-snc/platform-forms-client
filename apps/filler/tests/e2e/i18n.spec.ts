import { expect, test } from "@playwright/test";

test.describe("French language preference", () => {
  test.use({ locale: "fr-CA" });

  test("negotiates French, then persists a language change on the clean URL", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { name: "Page non trouvée", level: 1 })).toBeVisible();
    await expect(page).toHaveTitle("Page non trouvée");
    await expect(page.getByRole("heading", { name: "Sélection de la langue" })).toBeAttached();

    await page.getByRole("link", { name: "English", exact: true }).click();
    await expect(page).toHaveURL("http://localhost:3001/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
    await expect(page).toHaveTitle("Page not found");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("preserves query parameters when redirecting legacy locale URLs", async ({ page }) => {
  await page.goto("/fr?source=preview");
  await expect(page).toHaveURL("http://localhost:3001/?source=preview");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
});

test.describe("unsupported language preference", () => {
  test.use({ locale: "es" });

  test("falls back to English", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
  });
});

test("shows bilingual terms and keeps the route and query when switching languages", async ({ page }) => {
  await page.goto("/en/terms-of-use?source=test");
  await expect(page).toHaveURL("http://localhost:3001/terms-of-use?source=test");
  await expect(page.getByRole("heading", { name: "Terms of use", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#content");
  await expect(page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Service-level agreement" }))
    .toHaveAttribute("href", "/en/sla");

  await page.getByRole("link", { name: "Français", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:3001/terms-of-use?source=test");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { name: "Conditions d’utilisation", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Bas de page" })).toBeVisible();
});

test("renders the SLA tables and anchors in both languages", async ({ page }) => {
  await page.goto("/en/sla");
  await expect(page.getByRole("heading", { name: "Service-level agreement", level: 1 })).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();
  await expect(page.locator("#service-contacts-and-response-time")).toBeAttached();

  await page.getByRole("link", { name: "Français", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:3001/sla");
  await expect(page.getByRole("heading", { name: "Accord sur les niveaux de services", level: 1 })).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();
  await expect(page.locator("#contacts-relatifs-au-service-et-temps-de-reponse")).toBeAttached();
});

test("shows the form placeholder at the public form URL in both languages", async ({ page }) => {
  const response = await page.goto("/en/id/example-form?source=test");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL("http://localhost:3001/id/example-form?source=test");
  await expect(page.getByRole("heading", { name: "Form goes here", level: 1 })).toBeVisible();

  await page.getByRole("link", { name: "Français", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:3001/id/example-form?source=test");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { name: "Le formulaire apparaît ici", level: 1 })).toBeVisible();
});

test("keeps the footer at the bottom on short and long pages", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const path of ["/en/id/example-form", "/en/sla"]) {
      await page.goto(path);
      const positions = await page.evaluate(() => {
        const footer = document.querySelector("footer")!.getBoundingClientRect();
        const main = document.querySelector("main")!.getBoundingClientRect();
        return {
          footerTop: footer.top + window.scrollY,
          footerBottom: footer.bottom + window.scrollY,
          mainBottom: main.bottom + window.scrollY,
          pageBottom: document.documentElement.scrollHeight,
          viewportHeight: window.innerHeight,
        };
      });

      expect(positions.footerTop).toBeGreaterThanOrEqual(positions.mainBottom);
      expect(positions.footerBottom).toBeCloseTo(
        Math.max(positions.pageBottom, positions.viewportHeight),
        0
      );
      if (path.endsWith("sla")) {
        expect(positions.pageBottom).toBeGreaterThan(positions.viewportHeight);
      } else {
        expect(positions.pageBottom).toBe(positions.viewportHeight);
      }
    }
  }
});

test("shows the English not-found page with a 404 response", async ({ page }) => {
  const response = await page.goto("/en/missing-page");

  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Page not found");
  await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeFocused();
  await expect(page.getByText("Sorry, the page you’re looking for was not found.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to home" }))
    .toHaveAttribute("href", "https://articles.alpha.canada.ca/forms-formulaires/");
  await expect(page.getByRole("link", { name: "Get support" })).toHaveAttribute("href", "/en/support");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test.describe("French not-found page", () => {
  test.use({ locale: "fr-CA" });

  test("uses the negotiated language for an unmatched URL", async ({ page }) => {
    const response = await page.goto("/missing-page");

    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page).toHaveTitle("Page non trouvée");
    await expect(page.getByRole("heading", { name: "Page non trouvée", level: 1 })).toBeFocused();
    await expect(page.getByText("Désolé, la page que vous cherchez n'a pas été trouvée.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Obtenir du soutien" })).toHaveAttribute("href", "/fr/support");
  });
});
