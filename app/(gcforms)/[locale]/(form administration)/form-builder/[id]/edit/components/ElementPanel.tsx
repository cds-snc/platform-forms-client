"use client";
import { startTransition, useCallback, useEffect, useState, ViewTransition } from "react";
import { FormElementWithIndex } from "@lib/types/form-builder-types";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { PanelActions } from "./index";
import { FormElementTypes, FormElement } from "@lib/types";
import { useGroupStore } from "@lib/groups/useGroupStore";

import { cn } from "@lib/utils";
import { useHandleAdd } from "@lib/hooks/form-builder/useHandleAdd";
import { getTranslatedProperties } from "@formBuilder/actions";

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
  const { setChangeKey, setFocusInput, focusInput, remove, moveUp, moveDown, duplicateElement } =
    useTemplateStore((s) => ({
      getFocusInput: s.getFocusInput,
      setChangeKey: s.setChangeKey,
      setFocusInput: s.setFocusInput,
      focusInput: s.focusInput,
      remove: s.remove,
      moveUp: s.moveUp,
      moveDown: s.moveDown,
      duplicateElement: s.duplicateElement,
    }));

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

  const handleDuplicateCallback = useCallback(async () => {
    setFocusInput(true);
    const { en, fr } = await getTranslatedProperties("copy");
    duplicateElement(item.id, groupId, en, fr);
  }, [duplicateElement, groupId, item.id, setFocusInput]);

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
  const openActions = (anchor: HTMLButtonElement) => {
    setSelectedElementId(item.id);
    openEditorCommandMenu({
      anchor,
      elementId: item.id,
      mode: "actions",
    });
  };

  return (
    <div
      id={`element-${item.id}`}
      className={cn(
        `element-${item.index}`,
        "group",
        "relative mb-20 h-auto max-w-[800px] rounded-lg border-1 border-slate-200 bg-white shadow-sm",
        !hasSubPanel && "focus-within:bg-violet-50 hover:bg-violet-50",
        hasRules && "border-1 border-dashed border-slate-500",
        hasSubPanel &&
          "border border-slate-500 focus-within:outline focus-within:outline-2 focus-within:outline-offset-[-1px] focus-within:outline-indigo-700 hover:outline hover:outline-2 hover:outline-offset-[-1px] hover:outline-indigo-700",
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
          <ElementPreview item={item} onEdit={openEditor} onActions={openActions} />
        </ViewTransition>
      )}
      <PanelActions
        item={item}
        isFirstItem={item.index === 0}
        isLastItem={item.index === elements.length - 1}
        totalItems={elements.length}
        handleAdd={(type?: FormElementTypes) => {
          return handleAddElement(item.index, type);
        }}
        handleRemove={() => {
          remove(item.id, groupId);
          headlessTree?.current?.rebuildTree();
        }}
        handleMoveUp={() => {
          moveUp(item.index, groupId);
        }}
        handleMoveDown={() => {
          moveDown(item.index, groupId);
        }}
        handleDuplicate={handleDuplicateCallback}
      />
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
