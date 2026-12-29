"use client";
import React from "react";
import { cn } from "../utils";
import { useFormField as useField } from "../adapters/form";

interface FormGroupProps {
  children: React.ReactNode;
  name: string;
  className?: string;
  ariaDescribedBy?: string;
  ariaLabelledBy?: string;
  error?: boolean;
}

export const FormGroup = (props: FormGroupProps): React.ReactElement => {
  const { children, name, className, ariaDescribedBy, ariaLabelledBy, error } = props;

  const classes = cn("gc-form-group", "focus-group", { "gc-form-group--error": error }, className);

  useField(name); // note name=id

  return (
    <fieldset
      name={name}
      id={name}
      data-testid="formGroup"
      className={classes}
      aria-describedby={ariaDescribedBy}
      aria-labelledby={ariaLabelledBy}
    >
      {children}
    </fieldset>
  );
};
