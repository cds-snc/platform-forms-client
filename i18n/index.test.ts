import { describe, expect, it } from "vitest";
import { serverTranslation } from ".";

describe("serverTranslation", () => {
  it("resolves keys across the requested namespaces", async () => {
    const { t } = await serverTranslation(["common", "form-builder"], { lang: "en" });

    expect(t("gcFormsStart")).toBe("Create new");
    expect(t("title")).toBe("GC Forms");
  });
});
