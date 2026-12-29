// @vitest-environment jsdom

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CancelIcon } from "../src/adapters/icons";

describe("icons", () => {
  it("keeps the file remove icon at its intrinsic size", () => {
    const { container } = render(<CancelIcon />);
    const icon = container.querySelector("svg");

    expect(icon).toHaveAttribute("width", "24");
    expect(icon).toHaveAttribute("height", "24");
  });
});
