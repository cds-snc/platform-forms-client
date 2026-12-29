"use client";
import React, { type JSX } from "react";
import { useFormField as useField } from "../adapters/form";
import { ErrorMessage } from "../ErrorMessage/ErrorMessage";
import { InputFieldProps, HTMLTextInputTypeAttribute } from "../types";
import { cn } from "../utils";
import { useCharacterCount } from "../hooks/useCharacterCount";
import { getErrorMessageId } from "../a11y";

export interface TextInputProps extends InputFieldProps {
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
    questionLabel,
  } = props;
  const [field, meta, helpers] = useField<string>(props);

  const { updateCharacterError, hasCharacterError, ariaDescribedByIds, CharacterCountDisplay } =
    useCharacterCount({
      maxLength,
      id: id ?? "",
      lang,
      value: field.value,
      error: meta.error,
      setError: helpers.setError,
      questionLabel,
    });

  const handleTextInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    helpers.setValue(event.target.value);
    updateCharacterError(event.target.value);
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
