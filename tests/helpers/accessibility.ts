import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const expectNoAccessibilityViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag21aa", "wcag2aa", "best-practice", "section508"])
    .analyze();

  expect(results.violations).toEqual([]);
};
