"use client";
import React, { useState, useRef } from "react";
import { useFormField as useField } from "../adapters/form";
import { MAX_FILE_SIZE } from "../constants";

import { cn } from "../utils";
import { useTranslation } from "../i18n";
import { ErrorMessage } from "../ErrorMessage/ErrorMessage";
import { InputFieldProps } from "../types";
import { ALLOWED_FILE_TYPES, htmlInputAccept, isMimeTypeValid } from "@gcforms/core";
import { themes } from "../adapters/ui";
import { bytesToKbOrMbString, bytesToMb } from "../utils/fileSize";
import { announce } from "../announcer";
import { getDescribedByIds, getErrorMessageId } from "../a11y";

interface FileInputProps extends InputFieldProps {
  error?: boolean;
  hint?: React.ReactNode;
  fileType?: string | string[] | undefined;
  allowMulti?: boolean;
}

export type FileEventTarget = React.ChangeEvent<HTMLInputElement> & {
  files: FileList;
  target: HTMLInputElement;
};

import { ResetButton } from "./ResetButton";

// Heavily inspired by https://scottaohara.github.io/a11y_styled_form_controls/src/file-upload/

export const FileInput = (props: FileInputProps): React.ReactElement => {
  const [field, meta, helpers] = useField<{ name?: string; size?: number; content?: ArrayBuffer }>(
    props
  );
  const { setValue, setError, setTouched } = helpers;

  const { id, name, disabled, allowMulti, required, ariaDescribedBy, lang } = props;

  const { t } = useTranslation("common", { lng: lang === "fr" ? "fr" : "en" });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { value } = field;

  const [display, setDisplay] = useState<{
    source: typeof value;
    fileName: string | undefined;
    fileSize: {
      size: number | string;
      unit: "bytes" | "KB" | "MB";
    };
  }>({
    source: value,
    fileName: value?.name,
    fileSize: bytesToKbOrMbString(value?.size ?? 0, lang),
  });
  const currentDisplay =
    display.source === value
      ? display
      : {
          source: value,
          fileName: value?.name,
          fileSize: bytesToKbOrMbString(value?.size ?? 0, lang),
        };
  const { fileName, fileSize } = currentDisplay;
  const setFileName = (fileName: string) =>
    setDisplay((current) => ({
      ...(current.source === value
        ? current
        : {
            source: value,
            fileName: value?.name,
            fileSize: bytesToKbOrMbString(value?.size ?? 0, lang),
          }),
      fileName,
    }));
  const setFileSize = (fileSize: { size: number | string; unit: "bytes" | "KB" | "MB" }) =>
    setDisplay((current) => ({
      ...(current.source === value
        ? current
        : {
            source: value,
            fileName: value?.name,
            fileSize: bytesToKbOrMbString(value?.size ?? 0, lang),
          }),
      fileSize,
    }));

  const resetInput = () => {
    announce(t("fileInput.removedMessage", { fileName }));
    setFileName("");
    setFileSize({ size: 0, unit: "bytes" });
    setValue({});

    setError(undefined); // Clear the error
    setTouched(false); // Reset the touched state
  };

  const classes = cn(
    "gc-file-input",
    disabled ? "is-disabled" : "",
    allowMulti ? "file-up--compact" : "",
    props.className ? props.className : ""
  );

  const _onChange = async (e: FileEventTarget) => {
    if (e.target?.files) {
      const reader = new FileReader();
      const newFile = e.target.files[0];
      if (newFile) {
        reader.readAsArrayBuffer(newFile);
        reader.onloadend = async () => {
          fileInputRef.current!.value = ""; // Reset the input value to allow re-uploading the same file

          if (newFile.name !== fileName) {
            setFileName(newFile.name);

            // Check for file size
            if (newFile.size > MAX_FILE_SIZE) {
              setError(
                t("input-validation.file-upload.file-size-too-large.message", {
                  fileName: newFile.name,
                  maxSizeInMb: bytesToMb(MAX_FILE_SIZE),
                })
              );
              setFileName("");
              return;
            }

            // Check for file content
            const buffer = reader.result as ArrayBuffer;

            const validMime = await isMimeTypeValid(newFile.name, buffer, false);

            if (!validMime) {
              setError(
                t("input-validation.file-upload.mime.message", {
                  fileName: newFile.name,
                })
              );
              setFileName("");
              return;
            }

            setError(undefined); // Clear the error
            setTouched(false); // Reset the touched state

            // Successful file upload -- set the input
            setFileName(newFile.name);

            announce(t("fileInput.addedMessage", { fileName: newFile.name }));

            setFileSize(bytesToKbOrMbString(newFile.size, lang));

            setValue({
              name: newFile.name,
              size: newFile.size,
              content: buffer,
            });
          }
        };
      }
    }
  };

  // Ensure fileType is an array so we can map over it
  const itemFileTypes: string[] =
    typeof props.fileType === "string" ? [props.fileType] : props.fileType || [];

  let allowedFileTypes = "";

  // Map itemFileTypes to match ALLOWED_FILE_TYPES format and create a string for the accept attribute
  const allowedFileTypesSet = new Set<string>();
  itemFileTypes.forEach((type) => {
    const fileTypeInfo = ALLOWED_FILE_TYPES.find((t) => t.extensions.includes(type));
    if (fileTypeInfo) {
      allowedFileTypesSet.add(fileTypeInfo.mime);
      fileTypeInfo.extensions.forEach((ext) => allowedFileTypesSet.add(`.${ext}`));
    }
  });

  // if there are items in the allowedFileTypesSet create a string for the input accept attribute
  if (allowedFileTypesSet.size > 0) {
    allowedFileTypes = Array.from(allowedFileTypesSet).join(", ");
  }

  // Fallback to default allowed file types
  if (!allowedFileTypes) {
    allowedFileTypes = htmlInputAccept;
  }

  const errorMessageId = getErrorMessageId(id);
  const describedBy = getDescribedByIds(
    `${name}_file_selected`,
    ariaDescribedBy,
    meta.error ? errorMessageId : undefined
  );

  return (
    <>
      {meta.error && <ErrorMessage id={errorMessageId}>{meta.error}</ErrorMessage>}

      <div className={classes} data-testid="file">
        <div
          key={name}
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              fileInputRef.current?.click();
              e.preventDefault();
            }
          }}
          className={cn(themes.base, themes.secondary, "mr-4")}
          aria-disabled={disabled}
          aria-labelledby="file-input-button-text"
        >
          <span id="file-input-button-text" aria-hidden={true}>
            {t("file-upload-button-text")}
          </span>

          <input
            ref={fileInputRef}
            id={name}
            tabIndex={-1}
            type="file"
            accept={allowedFileTypes}
            onChange={_onChange}
            onClick={(e) => e.stopPropagation()}
            disabled={disabled}
            aria-required={required ? "true" : undefined}
            aria-invalid={meta.error ? "true" : undefined}
            aria-describedby={describedBy}
            multiple={allowMulti}
          />
        </div>
        <span id={`${name}_file_selected`} className="block">
          {fileName ? (
            <div className="my-4 max-w-fit border-2 border-gray-500 p-2">
              <span className="sr-only">{`${t(
                "file-upload-sr-only-file-selected"
              )}: ${fileName}`}</span>
              <span aria-hidden={true}>
                {fileName} ({fileSize.size} {t(`input-validation.${fileSize.unit}`)}){" "}
              </span>
              <ResetButton fileName={fileName} resetInput={resetInput} lang={lang} />
            </div>
          ) : (
            <span className="my-4 inline-block max-w-fit">{t("file-upload-no-file-selected")}</span>
          )}
        </span>
      </div>
    </>
  );
};
