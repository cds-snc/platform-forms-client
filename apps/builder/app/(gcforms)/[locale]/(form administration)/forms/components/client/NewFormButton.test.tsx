/**
 * @vitest-environment jsdom
 */

import { fireEvent, render, screen } from "@testing-library/react";
import type { MouseEventHandler, PropsWithChildren } from "react";
import { useParams } from "next/navigation";
import { vi } from "vitest";
import { NewFormButton } from "./NewFormButton";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
  }: PropsWithChildren<{
    href: string;
    onClick?: MouseEventHandler<HTMLAnchorElement>;
  }>) => (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    >
      {children}
    </a>
  ),
}));

vi.mock("@i18n/client", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const mockedUseParams = vi.mocked(useParams);

describe("NewFormButton", () => {
  beforeEach(() => {
    mockedUseParams.mockReturnValue({ locale: "en" });
    sessionStorage.setItem(
      "form-storage",
      JSON.stringify({ state: { form: { titleEn: "Imported form" } } })
    );
  });

  it("clears the previous form session when starting a new form", () => {
    render(<NewFormButton />);

    fireEvent.click(screen.getByRole("link"));

    expect(sessionStorage.getItem("form-storage")).toBeNull();
  });
});
