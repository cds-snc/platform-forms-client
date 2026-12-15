// @vitest-environment jsdom

import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SubmitProgress, dispatchSubmitProgress } from "../src";

describe("SubmitProgress", () => {
  it("updates from the package progress event", () => {
    render(<SubmitProgress />);

    expect(screen.getByRole("status").lastElementChild).not.toHaveClass("w-full");

    act(() => dispatchSubmitProgress({ progress: 0.5, message: "Uploading" }));

    expect(screen.getByText("Uploading")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
  });

  it("centers file upload progress without stretching the message", () => {
    render(<SubmitProgress spinner={false} progress={0.25} />);

    const progress = screen.getByRole("progressbar");
    expect(progress).toHaveAttribute("aria-valuenow", "25");
    expect(progress.parentElement?.parentElement).not.toHaveClass("w-full");
  });
});
