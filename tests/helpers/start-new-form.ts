import { type Page } from "@playwright/test";

export async function startNewForm(page: Page): Promise<string> {
  await page.goto("/form-builder");
  await page.getByTestId("start-new-form").click();
  await page.waitForURL(/\/form-builder\/[^/]+\/edit$/);

  const formId = new URL(page.url()).pathname.match(/\/form-builder\/([^/]+)\/edit$/)?.[1];
  if (!formId) {
    throw new Error("Could not find the new form ID in the builder URL");
  }

  return formId;
}
