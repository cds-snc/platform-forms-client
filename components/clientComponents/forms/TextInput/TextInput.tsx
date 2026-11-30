"use client";
import React, { type JSX } from "react";
import { useField } from "formik";
import { ErrorMessage } from "@clientComponents/forms";
import { useFieldError } from "@clientComponents/forms/Form/StructuredErrors";
import { InputFieldProps, HTMLTextInputTypeAttribute } from "@lib/types";
import { cn } from "@lib/utils";
import { useCharacterCount } from "@lib/hooks/useCharacterCount";
import { getErrorMessageId } from "@lib/a11yHelpers";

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
  } = props;
  const [field, meta, helpers] = useField(props);
  const { message } = useFieldError(field.name);

  const { updateCharacterError, hasCharacterError, ariaDescribedByIds, CharacterCountDisplay } =
    useCharacterCount({
      maxLength,
      id: id ?? "",
      name: field.name,
      lang,
      value: field.value,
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
        {message && <ErrorMessage id={errorMessageId}>{message}</ErrorMessage>}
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
