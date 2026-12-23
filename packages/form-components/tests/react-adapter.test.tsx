// @vitest-environment jsdom

import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { Formik, type FormikValues } from "formik";
import { describe, expect, it } from "vitest";
import { DynamicGroup } from "../src/DynamicRow/DynamicRow";
import { FileInput } from "../src/FileInput/FileInput";
import { FormAdapterProvider } from "../src/adapters/form";
import { useFormikFieldAdapter } from "../src/adapters/formik";
import { useFormAdapter } from "../src/adapters/react-form";

describe("React form adapter", () => {
  it("preserves field errors while validating and filters inactive fields", () => {
    const { result } = renderHook(() => {
      const adapter = useFormAdapter(() => ({ "1": "", "2": "" }));
      const [, first, firstHelpers] = adapter.useField("1");
      const [, second, secondHelpers] = adapter.useField("2");
      return { adapter, first, second, firstHelpers, secondHelpers };
    });

    act(() => {
      result.current.firstHelpers.setError("Invalid file");
      result.current.secondHelpers.setError("Other error");
    });

    let activeErrors: Record<string, unknown> = {};
    act(() => {
      activeErrors = result.current.adapter.validate({ "3": "Required" }, (name) => name === "1");
    });
    expect(activeErrors).toEqual({ "1": "Invalid file", "3": "Required" });
    expect(result.current.first.error).toBe("Invalid file");
    expect(result.current.second.error).toBe("Other error");

    act(() => result.current.firstHelpers.setError(undefined));
    act(() => {
      activeErrors = result.current.adapter.validate({}, (name) => name === "1");
    });
    expect(activeErrors).toEqual({});
    expect(result.current.first.error).toBeUndefined();
  });

  it("moves row values, errors, and touched metadata together on removal", () => {
    const { result } = renderHook(() => {
      const adapter = useFormAdapter(() => ({
        "6": [{ "0": "first" }, { "0": "second" }, { "0": "third" }],
      }));
      const [, , rows] = adapter.useField("6");
      const [, first, firstHelpers] = adapter.useField("6.0.0");
      const [, second, secondHelpers] = adapter.useField("6.1.0");
      const [, third, thirdHelpers] = adapter.useField("6.2.0");
      return { adapter, rows, first, second, third, firstHelpers, secondHelpers, thirdHelpers };
    });

    act(() => {
      result.current.firstHelpers.setError("First error");
      result.current.secondHelpers.setError("Second error");
      result.current.thirdHelpers.setError("Third error");
      result.current.secondHelpers.setTouched(true);
      result.current.adapter.validate({
        "6": [
          { "1": "First validation" },
          { "1": "Second validation" },
          { "1": "Third validation" },
        ],
      });
    });
    act(() => result.current.rows.removeItem?.(0));

    expect(result.current.adapter.values["6"]).toEqual([{ "0": "second" }, { "0": "third" }]);
    expect(result.current.first.error).toBe("Second error");
    expect(result.current.first.touched).toBe(true);
    expect(result.current.second.error).toBe("Third error");
    expect(result.current.second.touched).toBeUndefined();
    expect(result.current.third.error).toBeUndefined();
    expect(result.current.adapter.errors["6"]).toEqual([
      { "0": "Second error", "1": "Second validation" },
      { "0": "Third error", "1": "Third validation" },
    ]);
  });

  it("reindexes Formik row errors and touched metadata on removal", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <Formik
        initialValues={{ "3": [{ "0": "first" }, { "0": "second" }] }}
        onSubmit={() => undefined}
      >
        {children}
      </Formik>
    );
    const { result } = renderHook(
      () => {
        const [, , rows] = useFormikFieldAdapter<FormikValues[]>("3");
        const [, second, secondHelpers] = useFormikFieldAdapter("3.1.0");
        const [, first] = useFormikFieldAdapter("3.0.0");
        return { rows, first, second, secondHelpers };
      },
      { wrapper }
    );

    act(() => {
      result.current.secondHelpers.setError("Second error");
      result.current.secondHelpers.setTouched(true);
    });
    act(() => result.current.rows.removeItem?.(0));

    expect(result.current.first.value).toBe("second");
    expect(result.current.first.error).toBe("Second error");
    expect(result.current.first.touched).toBe(true);
  });

  it("resets values and metadata when the reset key changes or reset is called", () => {
    const { result, rerender } = renderHook(
      ({ key, initial }) => {
        const adapter = useFormAdapter(() => ({ "1": initial }), key);
        const [field, meta, helpers] = adapter.useField("1");
        return { adapter, field, meta, helpers };
      },
      { initialProps: { key: "first", initial: "one" } }
    );

    act(() => {
      result.current.helpers.setValue("edited");
      result.current.helpers.setError("Error");
      result.current.helpers.setTouched(true);
    });
    const helpers = result.current.helpers;
    rerender({ key: "first", initial: "ignored" });
    expect(result.current.field.value).toBe("edited");
    expect(result.current.helpers).toBe(helpers);
    rerender({ key: "second", initial: "two" });
    expect(result.current.field.value).toBe("two");
    expect(result.current.meta.error).toBeUndefined();
    expect(result.current.meta.touched).toBeUndefined();

    act(() => result.current.helpers.setValue("changed"));
    act(() => result.current.adapter.reset());
    expect(result.current.field.value).toBe("two");
  });

  it("updates stateful fields when values are reset externally", () => {
    function Form() {
      const adapter = useFormAdapter(() => ({
        "1": { name: "first.txt", size: 5, content: new ArrayBuffer(5) },
      }));
      const [, , helpers] = adapter.useField("1");
      return (
        <FormAdapterProvider useField={adapter.useField}>
          <button onClick={() => helpers.setValue({})}>Clear</button>
          <FileInput name="1" lang="en" />
        </FormAdapterProvider>
      );
    }

    render(<Form />);
    expect(screen.getByRole("button", { name: /first.txt/ })).toBeInTheDocument();
    fireEvent.click(screen.getByText("Clear"));
    expect(screen.queryByRole("button", { name: /first.txt/ })).not.toBeInTheDocument();
  });

  it("preserves parent validation errors alongside nested component errors", () => {
    const { result } = renderHook(() => {
      const adapter = useFormAdapter(() => ({ "3": [{ "0": "" }] }));
      const [, meta, helpers] = adapter.useField("3.0.0");
      return { adapter, meta, helpers };
    });
    act(() => result.current.helpers.setError("Invalid file"));
    let errors: Record<string, unknown> = {};
    act(() => {
      errors = result.current.adapter.validate({ "3": "At least two rows are required" });
    });
    expect(errors["3"]).toBe("At least two rows are required");
    expect(result.current.meta.error).toBe("Invalid file");
  });

  it("reindexes object-shaped row errors and rejects invalid removals", () => {
    const { result } = renderHook(() => {
      const adapter = useFormAdapter(() => ({ "3": [{ "0": "a" }, { "0": "b" }, { "0": "c" }] }));
      const [, , helpers] = adapter.useField("3");
      return { adapter, helpers };
    });
    act(() =>
      result.current.adapter.validate({ "3": { "0": "first", "1": "second", "2": "third" } })
    );
    act(() => result.current.helpers.removeItem?.(1));
    expect(result.current.adapter.errors["3"]).toEqual({ "0": "first", "1": "third" });
    expect(() => act(() => result.current.helpers.removeItem?.(-1))).toThrow("Cannot remove row");
  });

  it("uses row removal metadata when DynamicGroup deletes a row", () => {
    function Form() {
      const adapter = useFormAdapter(() => ({ "3": [{ "0": "first" }, { "0": "second" }] }));
      const [, first] = adapter.useField("3.0.0");
      const [, , second] = adapter.useField("3.1.0");
      return (
        <FormAdapterProvider useField={adapter.useField}>
          <button
            onClick={() => {
              second.setError("Second error");
              second.setTouched(true);
            }}
          >
            Mark second
          </button>
          <output>{`${first.error ?? "none"}:${first.touched ?? false}`}</output>
          <DynamicGroup name="3" title="Rows" rowElements={[]} lang="en" />
        </FormAdapterProvider>
      );
    }

    render(<Form />);
    fireEvent.click(screen.getByText("Mark second"));
    fireEvent.click(screen.getByTestId("delete-row-button-3.0"));
    expect(screen.getByText("Second error:true")).toBeInTheDocument();
  });
});
