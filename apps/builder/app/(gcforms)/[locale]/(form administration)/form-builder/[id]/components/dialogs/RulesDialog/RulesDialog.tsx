"use client";
import React, { useCallback, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@i18n/client";
import Markdown from "markdown-to-jsx/react";

import { Dialog, useDialogRef } from "@formBuilder/components/shared/Dialog";
import { useTemplateContext } from "@lib/hooks/form-builder/useTemplateContext";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useCustomEvent } from "@lib/hooks/useCustomEvent";
import { RulesForm } from "./RulesForm";
import { useTreeRef } from "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider";
import { FormElementWithIndex } from "@lib/types/form-builder-types";
import { Button } from "@clientComponents/globals/Buttons/Button";
import { type ChoiceRule } from "@gcforms/types";
import { choiceRulesToConditonalRules, cleanChoiceIdsFromRules } from "@gcforms/core";
import { getPathString } from "@lib/utils/form-builder/getPath";
import { useRefsContext } from "@formBuilder/[id]/edit/components/RefsContext";
import { logMessage } from "@lib/logger";

type RulesDialogEventDetails = {
  mode: "add" | "edit";
  itemId: number;
  optionId: string;
  targetElementId?: string;
  trigger: HTMLElement;
};

export const RulesDialog = () => {
  const [isOpen, setIsOpen] = React.useState(false);
  const { t } = useTranslation("form-builder");
  const { Event } = useCustomEvent();
  const dialog = useDialogRef();
  const { togglePanel } = useTreeRef();
  const router = useRouter();
  const { refs } = useRefsContext();

  const { saveDraftIfNeeded } = useTemplateContext();
  const { setChangeKey } = useTemplateStore((s) => ({
    setChangeKey: s.setChangeKey,
  }));

  const [mode, setMode] = React.useState<"add" | "edit">("add");
  const [item, setItem] = React.useState<FormElementWithIndex | undefined>(undefined);
  const [selectedOptionId, setSelectedOptionId] = React.useState<string | null>(null);
  const [selectedTargetElementId, setSelectedTargetElementId] = React.useState<string | null>(null);
  const [showLogicDetails, setShowLogicDetails] = useState(false);

  const choiceRulesRef = React.useRef<ChoiceRule[]>([]);
  const triggerRef = React.useRef<HTMLElement | null>(null);

  const { getFormElementWithIndexById, elements, updateField, getId } = useTemplateStore((s) => ({
    getFormElementWithIndexById: s.getFormElementWithIndexById,
    elements: s.form.elements,
    updateField: s.updateField,
    getId: s.getId,
  }));

  const descriptionId = `descriptionId-${useId()}`;

  const handleOpenDialog = useCallback(
    (detail: RulesDialogEventDetails) => {
      if (detail) {
        triggerRef.current = detail.trigger;
        const freshItem = getFormElementWithIndexById(detail.itemId);
        setItem(freshItem);
        setMode(detail.mode);
        setSelectedOptionId(detail.optionId);
        setSelectedTargetElementId(detail.targetElementId ?? null);
        setIsOpen(true);
      }
    },
    [getFormElementWithIndexById]
  );

  const handleSubmit = ({ item }: { item: FormElementWithIndex }) => {
    // Handle the case where there are no rules
    if (!choiceRulesRef.current || !choiceRulesRef.current.length) {
      elements.forEach((el) => {
        if (!el.properties.conditionalRules) return;
        const rules = cleanChoiceIdsFromRules(String(item.id), el.properties.conditionalRules);

        // Just return if updated rules match existing rules
        if (JSON.stringify(rules) === JSON.stringify(el.properties.conditionalRules)) return;

        // Update the element rules if they have changed
        const properties = { ...el.properties, conditionalRules: rules };
        updateField(getPathString(el.id, elements), properties);
      });
      handleClose();
      return;
    }

    const updatedRules = choiceRulesToConditonalRules(elements, choiceRulesRef.current);

    // Update the element rules
    Object.entries(updatedRules).forEach(([elementId, rules]) => {
      // A rule can't reference the item itself
      if (elementId === String(item.id)) return;

      const element = elements.find((el) => el.id == Number(elementId));
      if (!element) return;
      const properties = { ...element.properties, conditionalRules: rules };
      updateField(getPathString(Number(elementId), elements), properties);
    });
    handleClose();
  };

  useEffect(() => {
    Event.on("open-rules-dialog", handleOpenDialog);

    return () => {
      Event.off("open-rules-dialog", handleOpenDialog);
    };
  });

  const handleClose = async () => {
    await saveDraftIfNeeded();
    setChangeKey(String(new Date().getTime()));

    dialog.current?.close();
    setIsOpen(false);
  };

  useEffect(() => {
    if (isOpen || !triggerRef.current) return;

    const trigger = triggerRef.current;
    triggerRef.current = null;

    // If the trigger is not connected to the DOM, fall back to the question title
    const fallback = item ? refs?.current?.[item.id] : undefined;
    const target = trigger.isConnected ? trigger : fallback;
    target?.focus();
  }, [isOpen, item, refs]);

  const handletryLogicView = () => {
    const id = getId();
    if (!id) {
      logMessage.error("Cannot open the logic editor before the form has been saved.");
      return;
    }

    // Toggle the panel open as it may be closed.
    togglePanel && togglePanel(true);
    router.push(`/form-builder/${id}/edit/logic`);
  };

  return (
    <>
      {isOpen && item && (
        <Dialog
          dialogRef={dialog}
          actions={
            <>
              <Button
                data-testid="more-modal-save-button"
                className="mr-4"
                onClick={() => handleSubmit({ item })}
              >
                {t("save")}
              </Button>
              <Button
                theme="secondary"
                onClick={() => {
                  handleClose();
                }}
              >
                {t("cancel")}
              </Button>
            </>
          }
          handleClose={handleClose}
          title={
            mode === "edit"
              ? t("addConditionalRules.modalTitleEdit")
              : t("addConditionalRules.modalTitle")
          }
        >
          <div className="p-5">
            <p className="mb-4" id={descriptionId}>
              {t("addConditionalRules.modalDescription")}
            </p>
            <div className="mb-4">
              <Button theme={"link"} onClick={() => setShowLogicDetails(!showLogicDetails)}>
                {t("logic.tryitout.button")}
              </Button>
              <div
                id="viewLogicDetails"
                className={`border-x-4 border-gray-800 px-5 ${showLogicDetails ? "" : "hidden"}`}
              >
                <div className="my-4">
                  <Markdown options={{ forceBlock: false }}>{t("logic.tryitout.text")}</Markdown>
                </div>
                <Button theme={"primary"} onClick={handletryLogicView}>
                  {t("logic.tryitout.open")}
                </Button>
              </div>
            </div>
            <p className="mb-4">
              <strong>{t("addConditionalRules.warning")}</strong>
            </p>
            <RulesForm
              mode={mode}
              selectedOptionId={selectedOptionId}
              item={item}
              setItem={setItem}
              descriptionId={descriptionId}
              choiceRulesRef={choiceRulesRef}
              targetElementId={selectedTargetElementId}
            />
          </div>
        </Dialog>
      )}
    </>
  );
};
