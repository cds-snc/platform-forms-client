"use client";
import React, { useState, useRef } from "react";
import { useField } from "formik";
import { MAX_FILE_SIZE } from "@root/constants";

import { cn } from "@lib/utils";
import { useTranslation } from "@i18n/client";
import { ErrorMessage } from "@clientComponents/forms";
import { InputFieldProps } from "@lib/types";
import { ALLOWED_FILE_TYPES, htmlInputAccept, isMimeTypeValid } from "@gcforms/core";
import { themes } from "@clientComponents/globals/Buttons/themes";
import { bytesToKbOrMbString, bytesToMb } from "@lib/utils/fileSize";
import { announce } from "@gcforms/announce";
import { getDescribedByIds, getErrorMessageId } from "@lib/a11yHelpers";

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
  const [field, meta, helpers] = useField(props);
  const { setValue, setError, setTouched } = helpers;

  const { id, name, disabled, allowMulti, required, ariaDescribedBy, lang } = props;

  const { t } = useTranslation("common", { lng: lang });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chooseFileButtonRef = useRef<HTMLDivElement>(null);
  const { value } = field;

  const [fileName, setFileName] = useState(value?.name);
  const [fileSize, setFileSize] = useState<{
    size: number | string;
    unit: "bytes" | "KB" | "MB";
  }>(bytesToKbOrMbString(value?.size, lang));

  const resetInput = () => {
    announce(t("fileInput.removedMessage", { fileName }));
    setFileName("");
    setFileSize({ size: 0, unit: "bytes" });
    setValue({});

    setError(undefined); // Clear the error
    setTouched(false); // Reset the touched state
    chooseFileButtonRef.current?.focus();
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

            // Add a slight delay for VO to avoid this message strangly getting overritten by other messages
            setTimeout(
              () => announce(t("fileInput.addedMessage", { fileName: newFile.name })),
              750
            );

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
          ref={chooseFileButtonRef}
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
