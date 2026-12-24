"use client";
import { startTransition, useEffect, useState, ViewTransition } from "react";
import { FormElementWithIndex } from "@lib/types/form-builder-types";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { FormElement } from "@lib/types";
import { useGroupStore } from "@lib/groups/useGroupStore";

import { cn } from "@lib/utils";
import { useHandleAdd } from "@lib/hooks/form-builder/useHandleAdd";

import { useTreeRef } from "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider";
import { inputFeedbackPanelClassName } from "@formBuilder/components/shared/InputFeedback";
import { ElementPreview } from "./ElementPreview";
import { ElementEditDialog } from "./ElementEditDialog";
import {
  clearElementEditRequest,
  shouldOpenElementEdit,
  subscribeToElementEditRequest,
} from "@lib/hooks/form-builder/elementEditRequest";
import { openEditorCommandMenu } from "./EditorCommandMenu";

export const ElementPanel = ({
  item,
  elements,
  formId,
}: {
  item: FormElementWithIndex;
  elements: FormElement[];
  formId: string;
}) => {
  const { setChangeKey, setFocusInput, focusInput, remove, moveUp, moveDown } = useTemplateStore(
    (s) => ({
      getFocusInput: s.getFocusInput,
      setChangeKey: s.setChangeKey,
      setFocusInput: s.setFocusInput,
      focusInput: s.focusInput,
      remove: s.remove,
      moveUp: s.moveUp,
      moveDown: s.moveDown,
    })
  );

  const { headlessTree } = useTreeRef();
  const { handleAddElement } = useHandleAdd();
  const groupId = useGroupStore((state) => state.id);
  const selectedElementId = useGroupStore((state) => state.selectedElementId);
  const setSelectedElementId = useGroupStore((state) => state.setSelectedElementId);
  const [isEditing, setIsEditing] = useState(() => shouldOpenElementEdit(item.id));

  const forceRefresh = () => {
    setChangeKey(String(new Date().getTime())); //Force a re-render
  };

  const hasRules =
    (item.properties?.conditionalRules && item.properties?.conditionalRules?.length > 0) ?? false;

  const hasSubPanel = item.type === "dynamicRow";

  useEffect(
    () =>
      subscribeToElementEditRequest(item.id, () => {
        setSelectedElementId(item.id);
        setFocusInput(true);
        startTransition(() => setIsEditing(true));
      }),
    [item.id, setFocusInput, setSelectedElementId]
  );

  const openEditor = () => {
    setSelectedElementId(item.id);
    setFocusInput(true);
    startTransition(() => setIsEditing(true));
  };

  const closeEditor = () => {
    clearElementEditRequest(item.id);
    startTransition(() => setIsEditing(false));
    setFocusInput(false);
  };
  const showEditor = isEditing || (focusInput && selectedElementId === item.id);
  return (
    <div className="max-w-[800px]">
      <div
        id={`element-${item.id}`}
        className={cn(
          `element-${item.index}`,
          "group",
          "relative mx-1 mb-3 h-auto outline-2 outline-offset-2 outline-transparent transition-colors focus-within:outline-indigo-500",
          selectedElementId !== item.id && "hover:not-focus-within:outline-slate-400",
          selectedElementId === item.id && "outline-indigo-500",
          hasRules && "border-1 border-dashed border-slate-500",
          hasSubPanel && "focus-within:outline-indigo-700",
          inputFeedbackPanelClassName
        )}
        onPointerDown={() => setSelectedElementId(item.id)}
        onFocusCapture={() => setSelectedElementId(item.id)}
      >
        {!showEditor && (
          <ViewTransition
            name={`element-editor-${item.id}`}
            share="element-editor-morph"
            default="none"
          >
            <ElementPreview
              item={item}
              isSelected={selectedElementId === item.id}
              isFirst={item.index === 0}
              isLast={item.index === elements.length - 1}
              onEdit={openEditor}
              onMoveUp={() => moveUp(item.index, groupId)}
              onMoveDown={() => moveDown(item.index, groupId)}
              onInsert={() => {
                openEditorCommandMenu({
                  handleAdd: (type) => handleAddElement(item.index, type),
                });
              }}
              onDelete={() => {
                remove(item.id, groupId);
                setSelectedElementId(0);
                headlessTree?.current?.rebuildTree();
              }}
            />
          </ViewTransition>
        )}
      </div>
      {showEditor && (
        <ViewTransition
          name={`element-editor-${item.id}`}
          share="element-editor-morph"
          default="none"
        >
          <ElementEditDialog
            item={item}
            formId={formId}
            handleClose={closeEditor}
            onChangeMade={forceRefresh}
          />
        </ViewTransition>
      )}
    </div>
  );
};
