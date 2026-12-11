/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, afterEach, vi } from "vitest";
import React from "react";
import { cleanup } from "@testing-library/react";
import { ShortAnswer } from "../ShortAnswer";
import { withProviders, defaultStore as store } from "@lib/utils/form-builder/test-utils";

// Mock NextAuth
vi.mock("next-auth/react", () => ({
  useSession: () => ({
    data: { user: { email: "test@example.com" } },
    status: "authenticated",
  }),
  getSession: () => Promise.resolve({ user: { email: "test@example.com" } }),
}));

describe("ShortAnswer", () => {
  afterEach(cleanup);

  it("renders without errors", () => {
    const rendered = withProviders(
      // @ts-expect-error - store has string type but FormProperties expects FormElementTypes
      store,
      <ShortAnswer data-testid="short-answer">test content</ShortAnswer>
    );
    expect(rendered.container).toBeTruthy();
  });

  it("renders trailing content beside the field label", () => {
    const rendered = withProviders(
      // @ts-expect-error - store has string type but FormProperties expects FormElementTypes
      store,
      <ShortAnswer trailingContent={<span data-testid="required-control">Required</span>}>
        Checkboxes
      </ShortAnswer>
    );

    const requiredControl = rendered.getByTestId("required-control");
    expect(requiredControl.parentElement).toHaveClass("flex", "items-center", "justify-between");
    expect(requiredControl.parentElement).toHaveTextContent("Checkboxes");
  });
});
