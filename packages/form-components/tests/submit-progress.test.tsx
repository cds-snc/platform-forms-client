// @vitest-environment jsdom

import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SubmitProgress, dispatchSubmitProgress } from "../src";

describe("SubmitProgress", () => {
  it("updates from the package progress event", () => {
    render(<SubmitProgress />);

    act(() => dispatchSubmitProgress({ progress: 0.5, message: "Uploading" }));

    expect(screen.getByText("Uploading")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
  });
});
