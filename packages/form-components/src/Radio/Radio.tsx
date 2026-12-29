"use client";
import React, { type JSX } from "react";
import { useFormField as useField } from "../adapters/form";
import { Description } from "../Description/Description";
import { ChoiceFieldProps } from "../types";

export const Radio = (
  props: ChoiceFieldProps & JSX.IntrinsicElements["input"]
): React.ReactElement => {
  const { id, label, name, ariaDescribedBy } = props;
  const describedBy = props["aria-describedby"];
  const [field, , helpers] = useField<string>(name);
  return (
    <div className="gc-input-radio">
      {ariaDescribedBy ? (
        <Description id={id} className="gc-form-group-context">
          {ariaDescribedBy}
        </Description>
      ) : (
        ""
      )}
      <input
        className="gc-radio__input"
        id={id}
        type="radio"
        checked={field.value === label}
        onBlur={field.onBlur}
        onChange={() => helpers.setValue(label)}
        aria-describedby={describedBy}
        value={label} // This needs to be static... the actual label...
        name={name}
      />
      <label tabIndex={-1} className="gc-radio-label" htmlFor={id}>
        <span className="radio-label-text">{label}</span>
      </label>
    </div>
  );
};
