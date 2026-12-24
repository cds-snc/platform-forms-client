"use client";
import React, { useState } from "react";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { RichTextEditor } from "./RichTextEditor";
import { AddElementButton } from "./element-dialog/AddElementButton";
import { LocalizedElementProperties } from "@lib/types/form-builder-types";
import { EssentialBadge } from "@formBuilder/components/shared/EssentialBadge";
import { useHandleAdd } from "@lib/hooks/form-builder/useHandleAdd";
import { FormElementTypes } from "@lib/types";
import { cn } from "@lib/utils";
import Skeleton from "react-loading-skeleton";
import { useTranslation } from "@i18n/client";
import { FullScreenEditPage } from "../FullScreenEditPage";
import { RichText } from "@clientComponents/forms";
import { LocalizedFormProperties } from "@lib/types/form-builder-types";
import { openEditorCommandMenu } from "../EditorCommandMenu";
import { Tooltip } from "@formBuilder/components/shared/Tooltip";

export const RichTextLocked = ({
  id,
  beforeContent = null,
  summaryText,
  detailsText,
  addElement,
  children,
  schemaProperty,
  ariaLabel,
  className,
  hydrated,
  maxLength,
  persistentAdd = false,
}: {
  id: string;
  beforeContent?: React.ReactElement | null;
  summaryText: string;
  detailsText?: React.ReactElement;
  addElement: boolean;
  children?: React.ReactElement;
  schemaProperty: "introduction" | "privacyPolicy" | "confirmation";
  ariaLabel?: string;
  className?: string;
  hydrated?: boolean;
  maxLength?: number;
  persistentAdd?: boolean;
}) => {
  const { t } = useTranslation("form-builder");
  const [isEditing, setIsEditing] = useState(false);
  const { localizeField, form, translationLanguagePriority, changeKey } = useTemplateStore((s) => ({
    localizeField: s.localizeField,
    form: s.form,
    translationLanguagePriority: s.translationLanguagePriority,
    changeKey: s.changeKey,
  }));

  const localizedField = localizeField(
    LocalizedElementProperties.DESCRIPTION,
    translationLanguagePriority
  );

  const content = form[schemaProperty]?.[localizedField] ?? "";

  const path = `form.${schemaProperty}[${localizedField}]]`;

  const { handleAddElement } = useHandleAdd();
  const isPreview = schemaProperty === "introduction" || schemaProperty === "privacyPolicy";
  const formTitle =
    schemaProperty === "introduction"
      ? form[localizeField(LocalizedFormProperties.TITLE, translationLanguagePriority)]?.toString()
      : undefined;
  const previewLabel =
    schemaProperty === "introduction"
      ? t("elementPreview.editIntroduction")
      : t("elementPreview.editPrivacy");
  const editTitle =
    schemaProperty === "introduction"
      ? t("elementPreview.editIntroductionTitle")
      : t("elementPreview.editPrivacyTitle");

  const editor = (
    <>
      <div className="mx-5 mt-5 mb-7">
        <EssentialBadge />
        {beforeContent && beforeContent}
        <div className="flex">{children}</div>
        <details id={id} open={isPreview && isEditing}>
          <summary className="cursor-pointer text-sm font-bold underline">{summaryText}</summary>
          {detailsText && detailsText}

          {!hydrated && <Skeleton className="w-full" height={200} />}
          {hydrated && (
            <div key={translationLanguagePriority} className="mt-4 flex rounded border-2">
              <RichTextEditor
                key={`${path}:${translationLanguagePriority}:${changeKey}`}
                path={path}
                content={content}
                lang={translationLanguagePriority}
                ariaLabel={ariaLabel}
                maxLength={maxLength}
              />
            </div>
          )}
        </details>
      </div>

      <div className="flex">
        {addElement && !isPreview && (
          <div className="bottom-0 z-10 mx-auto -mb-7">
            <AddElementButton
              handleAdd={(type?: FormElementTypes) => {
                // Index is -1 because we want to add the element after the initial locked block and before the first element
                return handleAddElement(-1, type);
              }}
            />
          </div>
        )}
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "relative h-auto max-w-[800px]",
        isPreview &&
          "group mx-1 mt-3 mb-3 outline-2 outline-offset-2 outline-transparent transition-colors focus-within:outline-indigo-500 hover:not-focus-within:outline-slate-400",
        className
      )}
    >
      {isPreview ? (
        <>
          <button
            type="button"
            className="focus:outline-blue-focus absolute inset-0 z-[5] cursor-pointer outline-none focus:outline-3 focus:outline-offset-4"
            onClick={() => setIsEditing(true)}
            aria-label={previewLabel}
          />
          <div className="gc-formview pointer-events-none">
            {schemaProperty === "privacyPolicy" && <EssentialBadge />}
            {schemaProperty === "introduction" && (
              <h1
                className={cn("m-0! mb-4!", !formTitle && "font-normal text-slate-500")}
                aria-label={t("formTitle")}
              >
                {formTitle || t("placeHolderFormTitle")}
              </h1>
            )}
            {content && <RichText lang={translationLanguagePriority}>{content}</RichText>}
            {!content && schemaProperty === "privacyPolicy" && (
              <span className="block text-sm text-slate-500">
                {t("elementPreview.editPrivacyHint")}
              </span>
            )}
          </div>
          <div className="invisible absolute top-3 right-3 z-20 flex rounded-md bg-slate-800 text-white opacity-0 shadow-lg transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
            {addElement && (
              <Tooltip.Simple
                text={t("elementPreview.insertBelow")}
                side="top"
                tooltipClassName="z-[4000] px-3 py-2"
              >
                <button
                  type="button"
                  className="focus:outline-inset focus:outline-blue-focus px-3 py-2 text-white hover:bg-slate-700 focus:bg-slate-700 focus:outline-3"
                  onClick={() =>
                    openEditorCommandMenu({
                      handleAdd: (type) => handleAddElement(-1, type),
                    })
                  }
                  aria-label={t("elementPreview.insertBelow")}
                >
                  +
                </button>
              </Tooltip.Simple>
            )}
          </div>
          {isEditing && (
            <FullScreenEditPage title={editTitle} handleClose={() => setIsEditing(false)}>
              <div className="border-1 border-slate-200 bg-white shadow-sm">{editor}</div>
            </FullScreenEditPage>
          )}
          {addElement && persistentAdd && (
            <div className="mt-6">
              <AddElementButton
                handleAdd={(type?: FormElementTypes) => handleAddElement(-1, type)}
                text={t("addElement")}
                variant="full"
              />
            </div>
          )}
        </>
      ) : (
        editor
      )}
    </div>
  );
};
