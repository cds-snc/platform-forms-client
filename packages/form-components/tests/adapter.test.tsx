// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { FormAdapterProvider, TextInput, type FormFieldHook } from "../src";

const useLocalStateAdapter: FormFieldHook = <Value,>(options: { name: string } | string) => {
  const name = typeof options === "string" ? options : options.name;
  const [value, setValue] = useState<Value>(() => "" as Value);
  const [error, setError] = useState<string>();

  return [
    {
      name,
      value,
      onChange: (event) => setValue(event.target.value as Value),
      onBlur: () => undefined,
    },
    { value, error },
    {
      setValue,
      setError,
      setTouched: () => undefined,
    },
  ];
};

describe("form adapter", () => {
  it("does not require Formik for individual controls", () => {
    render(
      <FormAdapterProvider useField={useLocalStateAdapter}>
        <TextInput id="name" name="name" type="text" aria-label="Name" />
      </FormAdapterProvider>
    );

    expect(screen.getByTestId("textInput")).toHaveAttribute("name", "name");
  });
});
