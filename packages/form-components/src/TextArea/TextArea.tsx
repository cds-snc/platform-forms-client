"use client";
import React, { type JSX } from "react";
import { useFormField as useField } from "../adapters/form";
import { ErrorMessage } from "../ErrorMessage/ErrorMessage";
import { InputFieldProps } from "../types";
import { cn } from "../utils";
import { useCharacterCount } from "../hooks/useCharacterCount";
import { useWordCount } from "../hooks/useWordCount";
import { getErrorMessageId } from "../a11y";

export interface TextAreaProps extends InputFieldProps {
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
    questionLabel,
  } = props;

  const [field, meta, helpers] = useField<string>(props);

  const characterCountResult = useCharacterCount({
    maxLength,
    id: id ?? "",
    lang,
    value: field.value,
    error: meta.error,
    setError: helpers.setError,
    questionLabel,
  });
  const wordCountResult = useWordCount({
    maxWords,
    value: field.value,
    error: meta.error,
    setError: helpers.setError,
    id: id ?? "",
    lang,
    questionLabel,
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
        .filter((ids): ids is string => Boolean(ids))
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
        helpers.setValue(truncatedValue);
        characterCountResult.updateCharacterError(truncatedValue);
        wordCountResult.updateWordError(truncatedValue);
        return;
      }
    }
    helpers.setValue(nextValue);
    characterCountResult.updateCharacterError(nextValue);
    wordCountResult.updateWordError(nextValue);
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
