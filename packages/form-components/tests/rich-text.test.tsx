// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RichText } from "../src";

describe("RichText", () => {
  it("renders collapsible markdown without backtracking-sensitive parsing", () => {
    render(<RichText>{":::collapsible Privacy\nPersonal information\n:::"}</RichText>);

    expect(screen.getByText("Privacy")).toBeInTheDocument();
    expect(screen.getByText("Personal information")).toBeInTheDocument();
  });
});
