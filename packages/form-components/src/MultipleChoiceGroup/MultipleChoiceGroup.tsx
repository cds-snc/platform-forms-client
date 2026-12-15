"use client";
import React from "react";
import { useFormField as useField } from "../adapters/form";
import { ErrorMessage } from "../ErrorMessage/ErrorMessage";
import { Checkbox } from "../Checkbox/Checkbox";
import { Radio } from "../Radio/Radio";
import { ChoiceFieldProps, InputFieldProps } from "../types";
import { getDescribedByIds, getErrorMessageId } from "../a11y";

interface MultipleChoiceGroupProps extends InputFieldProps {
  choicesProps: Array<ChoiceFieldProps>;
  type: "checkbox" | "radio";
}

export const MultipleChoiceGroup = (props: MultipleChoiceGroupProps): React.ReactElement => {
  const { ariaDescribedBy, className, choicesProps, type } = props;

  // field contains name, value, onChange, and other required Form attributes.
  const [field, meta] = useField<string | string[]>(props);
  const errorMessageId = meta.error ? getErrorMessageId(field.name) : undefined;

  const choices = choicesProps.map((choice, index) => {
    const firstChoiceDescription =
      index === 0 ? getDescribedByIds(errorMessageId, ariaDescribedBy) : undefined;
    return type == "checkbox" ? (
      <Checkbox
        {...choice}
        key={index}
        name={field.name}
        className={className}
        aria-describedby={firstChoiceDescription}
      />
    ) : (
      <Radio
        {...choice}
        key={index}
        name={field.name}
        className={className}
        aria-describedby={firstChoiceDescription}
      />
    );
  });

  // map checkboxes
  return (
    <>
      {meta.error && <ErrorMessage id={errorMessageId}>{meta.error}</ErrorMessage>}
      {choices}
    </>
  );
};
