"use client";
import React, { useRef } from "react";
import { useTranslation } from "@i18n/client";

import { FormElementTypes } from "@lib/types";
import { ElementOptionsFilter } from "@lib/types/form-builder-types";
import { openEditorCommandMenu } from "@formBuilder/[id]/edit/components/EditorCommandMenu";
import { Tooltip } from "@formBuilder/components/shared/Tooltip";

export const AddElementButton = ({
  filterElements,
  handleAdd,
  text,
  variant = "compact",
}: {
  filterElements?: ElementOptionsFilter | undefined;
  handleAdd?: (type?: FormElementTypes) => void | number | Promise<void | number | undefined>;
  text?: string;
  variant?: "compact" | "full";
}) => {
  const { t } = useTranslation("form-builder");
  const inputRef = useRef<HTMLButtonElement>(null);
  const open = () => {
    openEditorCommandMenu({
      anchor: inputRef.current,
      filterElements,
      handleAdd,
    });
  };

  return (
    <Tooltip.Simple
      text={t("commandMenu.addElement")}
      side="right"
      tooltipClassName="z-[4000] px-3 py-2 text-sm"
    >
      <button
        ref={inputRef}
        type="button"
        data-testid="add-element"
        className={
          variant === "full"
            ? "focus:outline-blue-focus flex cursor-pointer items-center gap-2 rounded-md border-2 border-indigo-600 bg-white px-4 py-2 text-sm font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-3 focus:outline-offset-2"
            : "focus:outline-blue-focus flex size-9 cursor-pointer items-center justify-center rounded-md border-2 border-indigo-600 bg-slate-800 text-xl font-bold text-white shadow-sm hover:bg-slate-700 focus:bg-slate-700 focus:outline-3 focus:outline-offset-2"
        }
        aria-label={`${text || t("addElement")}. ${t("commandMenu.openHint")}`}
        onClick={open}
      >
        <span aria-hidden="true" className="text-xl">
          +
        </span>
        {variant === "full" && <span>{text || t("addElement")}</span>}
      </button>
    </Tooltip.Simple>
  );
};
