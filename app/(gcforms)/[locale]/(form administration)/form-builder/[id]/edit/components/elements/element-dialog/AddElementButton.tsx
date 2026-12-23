"use client";
import React, { useRef } from "react";
import { useTranslation } from "@i18n/client";

import { FormElementTypes } from "@lib/types";
import { ElementOptionsFilter } from "@lib/types/form-builder-types";
import { openEditorCommandMenu } from "@formBuilder/[id]/edit/components/EditorCommandMenu";

export const AddElementButton = ({
  filterElements,
  handleAdd,
  text,
}: {
  filterElements?: ElementOptionsFilter | undefined;
  handleAdd?: (type?: FormElementTypes) => void | number | Promise<void | number | undefined>;
  text?: string;
}) => {
  const { t } = useTranslation("form-builder");
  const inputRef = useRef<HTMLInputElement>(null);
  const open = () => {
    openEditorCommandMenu({
      anchor: inputRef.current,
      filterElements,
      handleAdd,
    });
  };

  return (
    <div className="relative w-[320px] max-w-full">
      <kbd
        className="pointer-events-none absolute top-1/2 left-3 flex size-7 -translate-y-1/2 items-center justify-center rounded border-2 border-indigo-500 bg-white font-mono text-lg font-bold text-indigo-700"
        aria-hidden="true"
      >
        /
      </kbd>
      <input
        ref={inputRef}
        type="text"
        data-testid="add-element"
        className="w-full rounded-lg border-1 border-slate-300 bg-white py-2 pr-3 pl-12 text-sm text-slate-700 shadow-sm outline-none placeholder:text-slate-500 focus:border-indigo-700 focus:ring-2 focus:ring-indigo-200"
        placeholder={text || t("commandMenu.addElementHint")}
        aria-label={`${text || t("addElement")}. ${t("commandMenu.openHint")}`}
        autoComplete="off"
        spellCheck={false}
        onKeyDown={(event) => {
          if (event.key === "/") {
            event.preventDefault();
            event.stopPropagation();
            open();
            return;
          }
          if (event.key === "Enter" || event.key === "ArrowDown") {
            event.preventDefault();
            event.stopPropagation();
            open();
          }
        }}
      />
    </div>
  );
};
