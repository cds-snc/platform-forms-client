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
  const isPreview = schemaProperty === "privacyPolicy";

  const editor = (
    <>
      <div className="mx-5 mt-5 mb-7">
        <EssentialBadge />
        {beforeContent && beforeContent}
        <div className="flex">{children}</div>
        <details id={id}>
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
        "relative h-auto max-w-[800px] border-1 border-slate-200 bg-white",
        isPreview && "mt-6 mb-20 rounded-lg shadow-sm",
        className
      )}
    >
      {isPreview ? (
        <>
          <button
            type="button"
            className="focus:outline-blue-focus block w-full cursor-pointer rounded-lg px-6 py-5 text-left hover:bg-violet-50 focus:bg-violet-50 focus:outline-3 focus:outline-offset-2"
            onClick={() => setIsEditing(true)}
            aria-label={t("elementPreview.editPrivacy")}
          >
            <EssentialBadge />
            {beforeContent}
            {content ? (
              <span className="mt-5 block text-sm text-slate-600">
                {t("elementPreview.privacyAdded")}
              </span>
            ) : (
              <span className="mt-5 block text-sm text-slate-500">
                {t("elementPreview.editPrivacyHint")}
              </span>
            )}
            <span className="mt-4 block text-right text-sm font-bold text-indigo-700">
              {t("elementPreview.editLabel")}
            </span>
          </button>
          {isEditing && (
            <FullScreenEditPage
              title={t("elementPreview.editPrivacyTitle")}
              handleClose={() => setIsEditing(false)}
            >
              <div className="rounded-xl border-1 border-slate-200 bg-white shadow-sm">
                {editor}
              </div>
            </FullScreenEditPage>
          )}
          {addElement && (
            <div className="absolute -bottom-[61px] left-1/2 z-10 -translate-x-1/2">
              <AddElementButton
                handleAdd={(type?: FormElementTypes) => handleAddElement(-1, type)}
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
