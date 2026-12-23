"use client";
import { ValidationErrorCode } from "@gcforms/core";
import React, { type JSX, useEffect, useRef } from "react";
import { useField, useFormikContext, type FieldValidator } from "formik";
import type { FieldValidationResult } from "@gcforms/core";
import { ErrorMessage } from "@clientComponents/forms";
import { InputFieldProps, HTMLTextInputTypeAttribute } from "@lib/types";
import { cn } from "@lib/utils";
import { useCharacterCount } from "@lib/hooks/useCharacterCount";
import { getErrorMessageId } from "@lib/a11yHelpers";

export interface TextInputProps extends InputFieldProps {
  validate?: FieldValidator;
  getValidationResult?: (value: unknown) => FieldValidationResult;
  questionLabel?: string;
  type: Exclude<HTMLTextInputTypeAttribute, "number">;
  placeholder?: string;
  spellCheck?: boolean;
}

export const TextInput = (
  props: TextInputProps & JSX.IntrinsicElements["input"]
): React.ReactElement => {
  const {
    id,
    type,
    className,
    required,
    ariaDescribedBy,
    placeholder,
    autoComplete,
    maxLength,
    spellCheck,
    lang,
  } = props;
  const [field, meta, helpers] = useField(props);
  const { validateField } = useFormikContext();
  const previousValue = useRef(field.value);

  useEffect(() => {
    const changed = previousValue.current !== field.value;
    previousValue.current = field.value;
    // Wait until Formik has the new value so we don't validate the previous one
    if (changed && meta.error && props.validate) {
      // No need to await validation, Formik updates the error when it finishes
      void validateField(props.name);
    }
  }, [field.value, meta.error, props.validate, props.name, validateField]);

  const result = meta.error && maxLength ? props.getValidationResult?.(field.value) : null;
  const code = result && !Array.isArray(result) && !("fields" in result) ? result.code : undefined;

  const { hasCharacterError, ariaDescribedByIds, CharacterCountDisplay } = useCharacterCount({
    maxLength,
    id: id ?? "",
    lang,
    value: field.value,
    hasCountError: !!meta.error && code === ValidationErrorCode.MaxLength,
  });

  const handleTextInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    void helpers.setValue(event.target.value, false);
  };

  const classes = cn("gcds-input-text", className, meta.error && "gcds-error");
  const errorMessageId = getErrorMessageId(id);

  return (
    <>
      <div aria-live={hasCharacterError ? "polite" : undefined}>
        {meta.error && <ErrorMessage id={errorMessageId}>{meta.error}</ErrorMessage>}
      </div>
      <input
        data-testid="textInput"
        className={classes}
        id={id}
        type={type}
        key={id}
        spellCheck={spellCheck}
        aria-required={required ? "true" : undefined}
        aria-invalid={meta.error ? "true" : undefined}
        autoComplete={autoComplete ? autoComplete : "off"}
        placeholder={placeholder}
        {...ariaDescribedByIds(!!meta.error, ariaDescribedBy)}
        {...field}
        onChange={handleTextInputChange}
      />
      <CharacterCountDisplay />
    </>
  );
};
