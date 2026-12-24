"use client";

import { FormikProvider, useFormik } from "formik";
import { useTranslation } from "@i18n/client";
import { FormElementWithIndex, LocalizedElementProperties } from "@lib/types/form-builder-types";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useGetSelectedOption } from "./SelectedElement";
import { GenerateElement, getFormInitialValues } from "@lib/formBuilder";
import { type PublicFormRecord } from "@gcforms/types";
import { Tooltip } from "@formBuilder/components/shared/Tooltip";

export const ElementPreview = ({
  item,
  isSelected,
  isFirst,
  isLast,
  onEdit,
  onMoveUp,
  onMoveDown,
  onInsert,
  onDelete,
}: {
  item: FormElementWithIndex;
  isSelected: boolean;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onInsert: () => void;
  onDelete: () => void;
}) => {
  const { t } = useTranslation("form-builder");
  const { localizeField, language } = useTemplateStore((state) => ({
    localizeField: state.localizeField,
    language: state.translationLanguagePriority,
  }));
  const selected = useGetSelectedOption(item);
  const title =
    item.properties[localizeField(LocalizedElementProperties.TITLE, language)]?.toString();
  const formik = useFormik({
    initialValues: getFormInitialValues(
      {
        id: "element-preview",
        isPublished: false,
        securityAttribute: "Protected A",
        form: {
          titleEn: "",
          titleFr: "",
          elements: [item],
          layout: [item.id],
        },
      } as PublicFormRecord,
      language
    ),
    onSubmit: () => undefined,
    enableReinitialize: true,
  });

  return (
    <div className="relative">
      <div className="px-5 py-5 pr-44">
        <FormikProvider value={formik}>
          <div className="gc-formview pointer-events-none" aria-hidden="true">
            <GenerateElement element={item} language={language} isTestMode />
          </div>
        </FormikProvider>
        {!title && (
          <span className="mt-3 block text-lg font-bold text-slate-500">
            {t("elementPreview.untitled")}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="focus:outline-blue-focus absolute inset-0 z-[5] cursor-pointer outline-none hover:not-focus:bg-slate-100/50 focus:bg-violet-50/20 focus:outline-3 focus:outline-offset-2"
        aria-label={t("elementPreview.edit", { type: selected.value })}
        aria-pressed={isSelected}
        data-testid={`edit-element-${item.id}`}
      />
      <div
        className={`absolute top-3 right-3 z-20 flex rounded-md bg-slate-800 text-white shadow-lg transition-opacity ${
          isSelected
            ? "visible opacity-100"
            : "invisible opacity-0 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
        }`}
        role="toolbar"
        aria-label={t("elementActions")}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <Tooltip.Simple text={t("moveUp")} side="top" tooltipClassName="z-[4000] px-3 py-2">
          <button
            type="button"
            className="px-3 py-2 text-white hover:bg-indigo-600 focus:bg-indigo-600 disabled:text-indigo-200"
            onClick={onMoveUp}
            disabled={isFirst}
            aria-label={t("moveUp")}
          >
            ↑
          </button>
        </Tooltip.Simple>
        <Tooltip.Simple text={t("moveDown")} side="top" tooltipClassName="z-[4000] px-3 py-2">
          <button
            type="button"
            className="border-l-1 border-indigo-400 px-3 py-2 text-white hover:bg-indigo-600 focus:bg-indigo-600 disabled:text-indigo-200"
            onClick={onMoveDown}
            disabled={isLast}
            aria-label={t("moveDown")}
          >
            ↓
          </button>
        </Tooltip.Simple>
        <Tooltip.Simple
          text={t("elementPreview.insertBelow")}
          side="top"
          tooltipClassName="z-[4000] px-3 py-2"
        >
          <button
            type="button"
            className="border-l-1 border-indigo-400 px-3 py-2 text-white hover:bg-indigo-600 focus:bg-indigo-600"
            onClick={onInsert}
            aria-label={t("elementPreview.insertBelow")}
          >
            +
          </button>
        </Tooltip.Simple>
        <Tooltip.Simple
          text={t("commandMenu.deleteElement")}
          side="top"
          tooltipClassName="z-[4000] px-3 py-2"
        >
          <button
            type="button"
            className="border-l-1 border-indigo-400 px-3 py-2 text-white hover:bg-red-700 focus:bg-red-700"
            onClick={onDelete}
            aria-label={t("commandMenu.deleteElement")}
          >
            ×
          </button>
        </Tooltip.Simple>
      </div>
    </div>
  );
};
