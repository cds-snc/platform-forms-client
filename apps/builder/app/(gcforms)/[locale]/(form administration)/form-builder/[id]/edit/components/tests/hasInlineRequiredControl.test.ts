import { describe, expect, it } from "vitest";
import { hasInlineRequiredControl } from "../hasInlineRequiredControl";

describe("hasInlineRequiredControl", () => {
  it("recognizes panels that render a field type heading", () => {
    expect(hasInlineRequiredControl("textField", -1)).toBe(true);
    expect(hasInlineRequiredControl("formattedDate", -1)).toBe(true);
    expect(hasInlineRequiredControl("date", -1)).toBe(true);
    expect(hasInlineRequiredControl("addressComplete", -1)).toBe(true);
  });

  it("keeps choice field controls inline only for top-level panels", () => {
    expect(hasInlineRequiredControl("checkbox", -1)).toBe(true);
    expect(hasInlineRequiredControl("dropdown", 0)).toBe(false);
  });

  it("does not inline controls for panels without a field type heading", () => {
    expect(hasInlineRequiredControl("richText", -1)).toBe(false);
  });
});
