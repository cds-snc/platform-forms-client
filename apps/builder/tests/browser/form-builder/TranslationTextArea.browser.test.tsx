import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { TranslationTextArea } from "@formBuilder/[id]/edit/translate/components/TranslationTextArea";

import "@root/styles/app.css";

describe("<TranslationTextArea />", () => {
  it("matches the height of the taller language without internal scrolling", async () => {
    const englishValue = "This is a longer translated value. ".repeat(10);
    const frenchValue = "Texte traduit court.";

    await render(
      <div className="flex w-72">
        <div className="relative flex-1">
          <TranslationTextArea
            aria-label="English translation"
            value={englishValue}
            readOnly
            rows={1}
          />
        </div>
        <div className="relative flex-1">
          <TranslationTextArea
            aria-label="French translation"
            value={frenchValue}
            readOnly
            rows={1}
          />
        </div>
      </div>
    );

    const englishTextarea = page.getByRole("textbox", { name: "English translation" }).element();
    const frenchTextarea = page.getByRole("textbox", { name: "French translation" }).element();

    expect(getComputedStyle(englishTextarea).getPropertyValue("field-sizing")).toBe("content");
    expect(englishTextarea.clientHeight).toBe(frenchTextarea.clientHeight);
    expect(englishTextarea.scrollHeight).toBeLessThanOrEqual(englishTextarea.clientHeight);
    expect(frenchTextarea.scrollHeight).toBeLessThanOrEqual(frenchTextarea.clientHeight);
    expect(englishTextarea.clientHeight).toBeGreaterThan(40);
  });
});
