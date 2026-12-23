"use client";

import { useState } from "react";
import { useTranslation } from "@i18n/client";
import { FormElementWithIndex, LocalizedElementProperties } from "@lib/types/form-builder-types";
import { PanelBodyRoot } from "./PanelBodyRoot";
import { FullScreenEditPage } from "./FullScreenEditPage";
import { ElementOptions } from "@formBuilder/[id]/components/dialogs/MoreDialog/ElementOptions";
import { Description } from "@formBuilder/[id]/components/dialogs/MoreDialog/Description";
import { useTemplateStore } from "@lib/store/useTemplateStore";

export const ElementEditDialog = ({
  item,
  formId,
  handleClose,
  onChangeMade,
}: {
  item: FormElementWithIndex;
  formId: string;
  handleClose: () => void;
  onChangeMade: () => void;
}) => {
  const { t } = useTranslation("form-builder");
  const { getFormElementById, getPathString, localizeField, language, updateField, setChangeKey } =
    useTemplateStore((state) => ({
      getFormElementById: state.getFormElementById,
      getPathString: state.getPathString,
      localizeField: state.localizeField,
      language: state.translationLanguagePriority,
      updateField: state.updateField,
      setChangeKey: state.setChangeKey,
    }));
  const [settingsItem, setSettingsItem] = useState(
    () => structuredClone(item) as typeof item & object
  );
  const [isQuestionIdValid, setIsQuestionIdValid] = useState(true);
  const [isCustomRegexValid, setIsCustomRegexValid] = useState(true);
  const [isNumberFieldOptionsValid, setIsNumberFieldOptionsValid] = useState(true);
  const isValid = isQuestionIdValid && isCustomRegexValid && isNumberFieldOptionsValid;

  const saveSettings = () => {
    const latestItem = getFormElementById(item.id);
    if (!latestItem) return;

    const titleKey = localizeField(LocalizedElementProperties.TITLE, language);
    const properties = {
      ...settingsItem.properties,
      [titleKey]: latestItem.properties[titleKey],
      choices: latestItem.properties.choices,
      subElements: latestItem.properties.subElements,
    };

    updateField(getPathString(item.id), properties);
    setChangeKey(String(new Date().getTime()));
    handleClose();
  };

  return (
    <FullScreenEditPage
      title={t("elementPreview.editTitle")}
      handleClose={handleClose}
      handleDone={saveSettings}
      doneDisabled={!isValid}
    >
      <div className="space-y-8">
        <div className="rounded-xl border-1 border-slate-200 bg-white px-8 shadow-sm">
          <PanelBodyRoot
            item={item}
            onChangeMade={onChangeMade}
            formId={formId}
            hideRequiredControl
          />
        </div>
        <div className="rounded-xl border-1 border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="mt-0! text-2xl! leading-8 font-bold">{t("moreOptions")}</h2>
          <Description
            item={settingsItem}
            setItem={(nextItem) => setSettingsItem({ ...nextItem, index: item.index })}
          />
          <ElementOptions
            item={settingsItem}
            setItem={(nextItem) => setSettingsItem({ ...nextItem, index: item.index })}
            setIsQuestionIdValid={setIsQuestionIdValid}
            setIsCustomRegexValid={setIsCustomRegexValid}
            setIsNumberFieldOptionsValid={setIsNumberFieldOptionsValid}
          />
        </div>
      </div>
    </FullScreenEditPage>
  );
};
