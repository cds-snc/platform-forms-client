// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { FormStateProvider, TextInput, type FormFieldStateHook } from "../src";

const useLocalFormState: FormFieldStateHook = <Value,>(options: { name: string } | string) => {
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

describe("form state", () => {
  it("renders individual controls through the field state hook", () => {
    render(
      <FormStateProvider useField={useLocalFormState}>
        <TextInput id="name" name="name" type="text" aria-label="Name" />
      </FormStateProvider>
    );

    expect(screen.getByTestId("textInput")).toHaveAttribute("name", "name");
  });
});
