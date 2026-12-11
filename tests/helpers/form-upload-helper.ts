import { Page } from "@playwright/test";
import path from "path";

export class FormUploadHelper {
  constructor(private page: Page) {}

  async uploadFormFixture(fixtureName: string, previewOnly: boolean = false): Promise<string> {
    // Navigate to form builder start page
    await this.page.goto("/en/form-builder");

    // Wait for the page to load
    await this.page.waitForLoadState("networkidle");

    // Upload the JSON fixture file to the hidden input
    const fixturePath = path.join(__dirname, "../../__fixtures__", `${fixtureName}.json`);

    // Set the file on the hidden input - this will trigger handleChange
    await this.page.setInputFiles("#file-upload", fixturePath);

    await this.page.waitForURL(/\/form-builder\/[^/]+\/preview$/, { timeout: 15000 });

    await this.page.waitForLoadState("networkidle");
    const formId = new URL(this.page.url()).pathname.match(
      /\/form-builder\/([^/]+)\/preview$/
    )?.[1];
    if (!formId) {
      throw new Error("Could not find the imported form ID in the preview URL");
    }

    if (previewOnly) {
      return formId;
    }

    // Click on the edit link in the left navigation using the testid
    const editLink = this.page.locator('[data-testid="edit"]');
    await editLink.click();

    // Wait for navigation to edit page
    await this.page.waitForURL(/\/form-builder\/[^/]+\/edit$/, { timeout: 15000 });
    await this.page.waitForLoadState("networkidle");

    await this.page.waitForSelector(
      'form, [data-testid="form-content"], .gc-form-wrapper, main, h1',
      { timeout: 10000 }
    );

    // Return the actual form ID
    return formId;
  }

  async visitFormPreview(formId: string): Promise<void> {
    await this.page.goto(`/form-builder/${formId}/preview`);
    await this.page.waitForLoadState("networkidle");

    // Wait for form content to load
    await this.page.waitForSelector('form, [data-testid="form-content"], h1', { timeout: 10000 });
  }

  async visitForm(formId: string): Promise<void> {
    await this.page.goto(`/form-builder/${formId}/preview`);
    await this.page.waitForLoadState("networkidle");

    // Wait for form elements to be present
    await this.page.waitForSelector('form, [data-testid="form-content"], h1', { timeout: 10000 });
  }

  async stayInBuilder(): Promise<void> {
    // Stay in the builder context where the form is already loaded
    // This might be more reliable than navigating to preview
    await this.page.waitForSelector('form, [data-testid="form-content"], h1', { timeout: 10000 });
  }

  async navigateToFormView(): Promise<void> {
    // Try to navigate to the form view within the builder
    // Look for a "Preview" or "View Form" button and click it
    const previewButton = this.page.getByRole("button", { name: /preview|view form/i });
    const previewButtonExists = await previewButton.isVisible().catch(() => false);

    if (previewButtonExists) {
      await previewButton.click();
      await this.page.waitForLoadState("networkidle");
    }

    // Wait for form content to load
    await this.page.waitForSelector('form, [data-testid="form-content"], h1', { timeout: 10000 });
  }

  async ensureFormIsLoaded(): Promise<void> {
    // Simple method to ensure we're on a page with form content
    // This can be called after upload to verify the form is ready for testing
    await this.page.waitForSelector(
      'form, [data-testid="form-content"], .gc-form-wrapper, main, h1',
      { timeout: 10000 }
    );
  }

  async visitPublicForm(formId: string): Promise<void> {
    await this.page.goto(`/en/forms/${formId}`);
    await this.page.waitForLoadState("networkidle");
  }

  async publishForm(formId: string) {
    // Navigate to settings page
    await this.page.goto(`/en/form-builder/${formId}/settings`);
    await this.page.waitForLoadState("networkidle");

    // Wait for settings page to be ready
    await this.page.waitForTimeout(1000);

    // We should already be on the settings page, but wait for the Intended Use section
    const intendedUseHeading = this.page.getByRole("heading", { name: "Intended use" });
    await intendedUseHeading.waitFor({ state: "visible", timeout: 10000 });

    // Scroll to the Intended Use section
    await intendedUseHeading.scrollIntoViewIfNeeded();

    // Click the first radio button (admin purpose) using the ID
    const intendedUseRadio = this.page.locator("input#purposeAndUseAdmin");
    await intendedUseRadio.scrollIntoViewIfNeeded();
    await intendedUseRadio.waitFor({ state: "visible", timeout: 5000 });
    await intendedUseRadio.check({ force: true });
    await this.page.waitForTimeout(1000); // Auto-save delay

    // Navigate to publish page
    await this.page.goto(`/en/form-builder/${formId}/publish`);

    // Click the Publish button to open the dialog
    const publishButton = this.page.getByRole("button", { name: /publish/i });

    if (await publishButton.isVisible()) {
      await publishButton.click();
      await this.page.waitForTimeout(2000);
    }

    // Fill in the "Publish form"
    const publishDialog = this.page.getByRole("heading", { name: "Publish form" });
    if (await publishDialog.isVisible()) {
      // Select a reason for publishing (first radio button)
      const reasonRadio = this.page.locator('input[type="radio"]').first();
      await reasonRadio.click();

      // Click Continue to publish
      await this.page.getByRole("button", { name: "Continue" }).click();
      await this.page.waitForLoadState("networkidle");
    }

    // Fill in "Tell us more about your form"
    const tellUsMoreDialog = this.page.getByRole("heading", {
      name: "Tell us more about your form",
    });

    if (await tellUsMoreDialog.isVisible()) {
      // Select type of form
      const typeSelect = this.page.locator("select").first();
      await typeSelect.selectOption({ index: 1 }); // Select first non-empty option

      // Fill in description
      const descriptionTextarea = this.page.locator("textarea").first();
      await descriptionTextarea.fill("Test form description");

      // Click Continue
      await this.page.getByRole("button", { name: "Continue" }).click();
    }

    // Wait for the redirect to the published page (may take longer)
    await this.page.waitForURL(new RegExp(`/form-builder/${formId}/published`), {
      timeout: 60000,
    });
    await this.page.waitForLoadState("networkidle");
  }
}
