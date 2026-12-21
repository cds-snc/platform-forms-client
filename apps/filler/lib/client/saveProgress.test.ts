import { describe, expect, it } from "vitest";
import type { PublicFormRecord } from "@gcforms/types";
import { createProgressHtml } from "./saveProgress";

describe("save progress", () => {
  it("embeds resumable values without file content", () => {
    const formRecord = {
      id: "form-1",
      isPublished: true,
      versionNumber: 3,
      securityAttribute: "Unclassified",
      form: {
        titleEn: "Example",
        titleFr: "Exemple",
        elements: [],
        layout: [],
      },
    } as PublicFormRecord;
    const html = createProgressHtml({
      formRecord,
      values: {
        "1": {
          name: "evidence.pdf",
          size: 100,
          content: new ArrayBuffer(100),
        },
      },
      currentGroup: "review",
      language: "en",
      host: "https://forms.example",
    });
    const encoded = html.match(/id="form-data">(\{.*\})<\/script>/)?.[1];
    const wrapper = JSON.parse(encoded ?? "{}");
    const decoded = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(wrapper.data), (character) =>
          character.charCodeAt(0),
        ),
      ),
    );

    expect(decoded).toMatchObject({
      id: "form-1",
      currentGroup: "review",
      language: "en",
      versionNumber: 3,
      restoredForm: true,
    });
    expect(decoded.values["1"]).toEqual({ name: "evidence.pdf", size: 100 });
    expect(html).toContain("/en/id/form-1/resume");
  });
});
