/**
 * @vitest-environment jsdom
 */
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form, Formik } from "formik";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FormattedDate } from "./FormattedDate";
import { FormattedDate as ReviewFormattedDate } from "../Review/FormElements/FormattedDate";
import { FormElementTypes } from "@gcforms/types";

vi.mock("@i18n/client", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock("@clientComponents/forms", () => ({
  ErrorMessage: ({
    children,
    id,
    role = false,
  }: {
    children: React.ReactNode;
    id?: string;
    role?: "alert" | false;
  }) => (
    <p id={id} data-testid="errorMessage" {...(role ? { role } : {})}>
      {children}
    </p>
  ),
}));

const renderFormattedDate = (
  props: Partial<React.ComponentProps<typeof FormattedDate>> = {},
  initialErrors: Record<string, string> = {}
) =>
  render(
    <Formik initialValues={{ date: "" }} initialErrors={initialErrors} onSubmit={vi.fn()}>
      <Form>
        <FormattedDate id="date" name="date" label="Date" {...props} />
      </Form>
    </Formik>
  );

describe("FormattedDate accessibility", () => {
  afterEach(() => cleanup());

  it("uses ARIA required state without native required attributes", () => {
    renderFormattedDate({ required: true, description: "Date help" });

    const controls = [
      screen.getByTestId("year-number"),
      screen.getByTestId("month-number"),
      screen.getByTestId("day-number"),
    ];

    controls.forEach((control) => {
      expect(control).not.toHaveAttribute("required");
      expect(control).toHaveAttribute("aria-required", "true");
      expect(control).not.toHaveAttribute("aria-invalid");
    });

    expect(screen.getByTestId("formattedDate")).toHaveAttribute("aria-describedby", "desc-date");
    expect(screen.getByTestId("description")).toHaveAttribute("id", "desc-date");
    expect(screen.getByTestId("required")).toBeInTheDocument();
  });

  it("supports optional select and date controls", () => {
    renderFormattedDate({ monthSelector: "select" });

    const controls = [
      screen.getByTestId("year-number"),
      screen.getByTestId("month-select"),
      screen.getByTestId("day-number"),
    ];

    controls.forEach((control) => {
      expect(control).not.toHaveAttribute("required");
      expect(control).not.toHaveAttribute("aria-required");
      expect(control).not.toHaveAttribute("aria-invalid");
    });
  });

  it("associates validation errors with the fieldset and date controls", () => {
    renderFormattedDate(
      { required: true, description: "Date help" },
      { date: "Enter a valid date" }
    );

    expect(screen.getByTestId("formattedDate")).toHaveAttribute(
      "aria-describedby",
      "errorMessage-date desc-date"
    );

    expect(screen.getByTestId("year-number")).toHaveAttribute(
      "aria-describedby",
      "errorMessage-date date-description-year"
    );
    expect(screen.getByTestId("month-number")).toHaveAttribute(
      "aria-describedby",
      "errorMessage-date date-description-month"
    );
    expect(screen.getByTestId("day-number")).toHaveAttribute(
      "aria-describedby",
      "errorMessage-date date-description-day"
    );

    ["year-number", "month-number", "day-number"].forEach((testId) => {
      expect(screen.getByTestId(testId)).toHaveAttribute("aria-invalid", "true");
    });

    const error = screen.getByTestId("errorMessage");
    expect(error).toHaveAttribute("id", "errorMessage-date");
    expect(error).toHaveTextContent("Enter a valid date");
  });
});

describe("FormattedDate serialization", () => {
  afterEach(() => cleanup());

  it("serializes in year-month-day order regardless of entry order or display format", async () => {
    const { container } = renderFormattedDate({ dateFormat: "DD-MM-YYYY" });
    const hiddenInput = container.querySelector('input[type="hidden"]');
    expect(hiddenInput).toHaveValue("");

    fireEvent.change(screen.getByTestId("month-number"), { target: { value: "11" } });
    await waitFor(() => expect(hiddenInput).toHaveValue('{"MM":11}'));

    fireEvent.change(screen.getByTestId("year-number"), { target: { value: "2026" } });
    fireEvent.change(screen.getByTestId("day-number"), { target: { value: "30" } });
    await waitFor(() => expect(hiddenInput).toHaveValue('{"YYYY":2026,"MM":11,"DD":30}'));

    fireEvent.change(screen.getByTestId("year-number"), { target: { value: "" } });
    await waitFor(() => expect(hiddenInput).toHaveValue('{"MM":11,"DD":30}'));

    fireEvent.change(screen.getByTestId("year-number"), { target: { value: "2027" } });
    await waitFor(() => expect(hiddenInput).toHaveValue('{"YYYY":2027,"MM":11,"DD":30}'));
  });
});

describe("FormattedDate review", () => {
  afterEach(() => cleanup());

  it.each([
    ["YYYY-MM-DD", "2026-01-03"],
    ["DD-MM-YYYY", "03-01-2026"],
    ["MM-DD-YYYY", "01-03-2026"],
    [undefined, "2026-01-03"],
  ])("uses configured format %s for responses with reordered keys", (dateFormat, expected) => {
    render(
      <ReviewFormattedDate
        formItem={{
          type: FormElementTypes.formattedDate,
          label: "Date",
          values: '{"MM":1,"YYYY":2026,"DD":3}',
          element: {
            id: 1,
            type: FormElementTypes.formattedDate,
            properties: { titleEn: "Date", titleFr: "Date", dateFormat },
          },
        }}
      />
    );

    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});
