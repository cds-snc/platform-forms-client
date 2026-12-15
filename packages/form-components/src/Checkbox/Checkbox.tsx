"use client";
import React, { type JSX } from "react";
import { useFormField as useField } from "../adapters/form";
import { Description } from "../Description/Description";
import { ChoiceFieldProps } from "../types";

export const Checkbox = (
  props: ChoiceFieldProps & JSX.IntrinsicElements["input"]
): React.ReactElement => {
  const { id, label, required, name, ariaDescribedBy } = props;
  const describedBy = props["aria-describedby"];
  const [field, meta, helpers] = useField<string[]>(props);
  const hasError = Boolean(meta.error);
  const values = Array.isArray(field.value) ? field.value : [];
  const checked = values.includes(label);
  return (
    <div className="gc-input-checkbox" data-testid={id}>
      {ariaDescribedBy && (
        <Description id={id} className="gc-form-group-context">
          {ariaDescribedBy}
        </Description>
      )}
      <input
        className="gc-input-checkbox__input"
        id={id}
        type="checkbox"
        value={label}
        checked={checked}
        onBlur={field.onBlur}
        onChange={() =>
          helpers.setValue(checked ? values.filter((value) => value !== label) : [...values, label])
        }
        aria-required={required ? "true" : undefined}
        aria-invalid={hasError ? "true" : undefined}
        aria-describedby={describedBy}
        name={name}
      />
      {/* Set tabIndex to -1 see https://stackoverflow.com/questions/49662769/focus-within-styles-flash-when-clicking-an-input-label  */}
      <label tabIndex={-1} className="gc-checkbox-label" htmlFor={id}>
        <span className="checkbox-label-text">{label}</span>
      </label>
    </div>
  );
};
