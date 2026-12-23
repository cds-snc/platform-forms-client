"use client";

import { useTranslation } from "@i18n/client";
import { FormElementWithIndex, LocalizedElementProperties } from "@lib/types/form-builder-types";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useGetSelectedOption } from "./SelectedElement";
import { cn } from "@lib/utils";

const choiceTypes = new Set(["radio", "checkbox", "dropdown", "combobox", "attestation"]);

export const ElementPreview = ({
  item,
  onEdit,
  onActions,
}: {
  item: FormElementWithIndex;
  onEdit: () => void;
  onActions: (trigger: HTMLButtonElement) => void;
}) => {
  const { t } = useTranslation("form-builder");
  const { localizeField, language } = useTemplateStore((state) => ({
    localizeField: state.localizeField,
    language: state.translationLanguagePriority,
  }));
  const selected = useGetSelectedOption(item);
  const title =
    item.properties[localizeField(LocalizedElementProperties.TITLE, language)]?.toString();
  const description =
    item.properties[localizeField(LocalizedElementProperties.DESCRIPTION, language)]?.toString();
  const choices = item.properties.choices;
  const isRequired = item.properties.validation?.required;

  return (
    <div className="relative rounded-lg">
      <button
        type="button"
        onClick={onEdit}
        className="focus:outline-blue-focus block w-full cursor-pointer rounded-lg px-6 py-5 pr-40 text-left outline-none hover:bg-violet-50 focus:bg-violet-50 focus:outline-3 focus:outline-offset-2"
        aria-label={t("elementPreview.edit", { type: selected.value })}
        data-testid={`edit-element-${item.id}`}
      >
        <span className="mb-3 flex items-center justify-between gap-4">
          <span className="rounded-full border border-violet-300 bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">
            {selected.value}
          </span>
        </span>

        <span className={cn("block text-lg font-bold", !title && "text-slate-500")}>
          {title || t("elementPreview.untitled")}
          {isRequired && (
            <span className="ml-1 text-red-700" aria-label={t("required")}>
              *
            </span>
          )}
        </span>

        {description && <span className="mt-2 block text-sm text-slate-600">{description}</span>}

        <span className="mt-5 block" aria-hidden="true">
          {choiceTypes.has(String(selected.id)) && choices?.length ? (
            <span className="space-y-2">
              {choices.slice(0, 4).map((choice, index) => (
                <span key={`${item.id}-${index}`} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "block size-4 shrink-0 border-1 border-slate-500 bg-white",
                      item.type === "radio" && "rounded-full"
                    )}
                  />
                  <span className="text-sm text-slate-700">
                    {choice[language] || t("elementPreview.emptyOption")}
                  </span>
                </span>
              ))}
              {choices.length > 4 && (
                <span className="block text-sm text-slate-500">
                  {t("elementPreview.moreOptions", { count: choices.length - 4 })}
                </span>
              )}
            </span>
          ) : item.type === "dynamicRow" ? (
            <span className="block rounded border-1 border-dashed border-slate-400 bg-slate-50 p-4 text-sm text-slate-600">
              {t("elementPreview.repeatingSet", {
                count: item.properties.subElements?.length ?? 0,
              })}
            </span>
          ) : (
            <span className="block min-h-11 rounded border-1 border-slate-400 bg-white px-3 py-2 text-sm text-slate-500">
              {item.type === "fileInput"
                ? t("elementPreview.fileUpload")
                : item.type === "textArea"
                  ? t("elementPreview.longAnswer")
                  : t("elementPreview.answer")}
            </span>
          )}
        </span>
      </button>
      <div className="absolute top-4 right-4 z-10 flex overflow-hidden rounded-lg border-1 border-indigo-700 bg-white shadow-sm">
        <button
          type="button"
          className="focus:outline-inset focus:outline-blue-focus px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-3"
          onClick={onEdit}
          aria-label={t("elementPreview.edit", { type: selected.value })}
        >
          {t("elementPreview.editLabel")}
        </button>
        <button
          type="button"
          className="focus:outline-inset focus:outline-blue-focus border-l-1 border-indigo-700 px-3 py-2 text-indigo-700 hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-3"
          onClick={(event) => onActions(event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              onActions(event.currentTarget);
            }
          }}
          aria-label={t("elementPreview.actions", { type: selected.value })}
          aria-haspopup="menu"
          data-testid={`element-actions-${item.id}`}
        >
          <span aria-hidden="true" className="block translate-y-[-1px] text-xs">
            ▼
          </span>
        </button>
      </div>
    </div>
  );
};
