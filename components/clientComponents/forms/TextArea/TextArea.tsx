"use client";
import { ValidationErrorCode } from "@gcforms/core";
import React, { type JSX, useEffect, useRef } from "react";
import { useField, useFormikContext } from "formik";
import type { TextInputProps } from "../TextInput/TextInput";
import { ErrorMessage } from "@clientComponents/forms";
import { InputFieldProps } from "@lib/types";
import { cn } from "@lib/utils";
import { useCharacterCount } from "@lib/hooks/useCharacterCount";
import { useWordCount } from "@lib/hooks/useWordCount";
import { getErrorMessageId } from "@lib/a11yHelpers";

export interface TextAreaProps extends InputFieldProps {
  validate?: TextInputProps["validate"];
  getValidationResult?: TextInputProps["getValidationResult"];
  questionLabel?: string;
  children?: React.ReactNode;
  maxWords?: number;
  placeholder?: string;
}

export const TextArea = (
  props: TextAreaProps & JSX.IntrinsicElements["textarea"]
): React.ReactElement => {
  const {
    id,
    className,
    ariaDescribedBy,
    required,
    children,
    placeholder,
    maxLength,
    maxWords,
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

  const result =
    meta.error && (maxLength || maxWords) ? props.getValidationResult?.(field.value) : null;
  const code = result && !Array.isArray(result) && !("fields" in result) ? result.code : undefined;

  const characterCountResult = useCharacterCount({
    maxLength,
    id: id ?? "",
    lang,
    value: field.value,
    hasCountError: !!meta.error && code === ValidationErrorCode.MaxLength,
  });
  const wordCountResult = useWordCount({
    maxWords,
    value: field.value,
    hasCountError: !!meta.error && code === ValidationErrorCode.MaxWords,
    id: id ?? "",
    lang,
  });

  // Merge the aria-describedby values
  const characterCountAriaIds = characterCountResult.ariaDescribedByIds(
    !!meta.error,
    ariaDescribedBy
  );
  const wordCountAriaIds = wordCountResult.ariaDescribedByIds(!!meta.error, undefined); // Don't pass ariaDescribedBy twice
  // Combine them
  const mergedAriaDescribedBy = [
    ...new Set(
      [characterCountAriaIds["aria-describedby"], wordCountAriaIds["aria-describedby"]]
        .filter(Boolean)
        .flatMap((ids) => ids.split(/\s+/))
    ),
  ].join(" ");

  const handleTextAreaChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = event.target.value;
    if (maxWords) {
      // Prevent more words than maxWords
      const words = nextValue.split(/\s+/).filter(Boolean);
      if (words.length > maxWords) {
        const truncatedValue = words.slice(0, maxWords).join(" ");
        void helpers.setValue(truncatedValue, false);
        return;
      }
    }
    void helpers.setValue(nextValue, false);
  };

  const classes = cn("gcds-textarea", className, meta.error && "gcds-error");
  const errorMessageId = getErrorMessageId(id);

  return (
    <>
      <div
        aria-live={
          characterCountResult.hasCharacterError || wordCountResult.hasWordError
            ? "polite"
            : undefined
        }
      >
        {meta.error && <ErrorMessage id={errorMessageId}>{meta.error}</ErrorMessage>}
      </div>
      <textarea
        data-testid="textarea"
        className={classes}
        id={id}
        aria-required={required ? "true" : undefined}
        aria-invalid={meta.error ? "true" : undefined}
        placeholder={placeholder}
        {...(mergedAriaDescribedBy ? { "aria-describedby": mergedAriaDescribedBy } : {})}
        {...field}
        onChange={handleTextAreaChange}
      >
        {children}
      </textarea>
      <characterCountResult.CharacterCountDisplay />
      <wordCountResult.WordCountDisplay />
    </>
  );
};
