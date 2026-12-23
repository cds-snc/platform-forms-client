"use client";
import React from "react";
import { useTranslation } from "@i18n/client";

import {
  FormElementWithIndex,
  Language,
  LocalizedElementProperties,
} from "@lib/types/form-builder-types";
import { SelectedElement, ElementRequired } from ".";
import { Question } from "./elements";
import { QuestionDescription } from "./elements/question/QuestionDescription";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { cn } from "@lib/utils";
import { ManagedDataDetails } from "./ManagedDataDetails";
import { ConditionalIndicator } from "@formBuilder/components/shared/conditionals/ConditionalIndicator";

export const PanelBody = ({
  item,
  elIndex = -1,
  onQuestionChange,
  onRequiredChange,
  formId,
  hideRequiredControl = false,
}: {
  item: FormElementWithIndex;
  elIndex?: number;
  onQuestionChange: (itemId: number, val: string, lang: Language) => void;
  onRequiredChange: (itemId: number, checked: boolean) => void;
  formId: string;
  hideRequiredControl?: boolean;
}) => {
  const { t } = useTranslation("form-builder");
  const isRichText = item.type === "richText";
  const isDynamicRow = item.type === "dynamicRow";

  const isAddressComplete = item.type === "addressComplete";
  const hasCustomRegex =
    item.properties.validation?.type === "custom" && item.properties.validation.regex;

  const properties = item.properties;
  const maxLength = properties?.validation?.maxLength;
  const maxWords = properties?.validation?.maxWords;

  const { localizeField, translationLanguagePriority } = useTemplateStore((s) => ({
    localizeField: s.localizeField,
    translationLanguagePriority: s.translationLanguagePriority,
  }));

  const description =
    properties[localizeField(LocalizedElementProperties.DESCRIPTION, translationLanguagePriority)];

  const describedById = description ? `item${item.id}-describedby` : undefined;
  const isCanadianOnly = item.properties.addressComponents?.canadianOnly ?? true;
  const autocompleteDetails = item.properties.autoComplete && (
    <div data-testid={`autocomplete-${item.id}`} className="mt-5 text-sm">
      <strong>{t("autocompleteIsSetTo")}</strong>{" "}
      {t(`autocompleteOptions.${item.properties.autoComplete}`)}
    </div>
  );
  const managedDataDetails = item.properties.managedChoices && <ManagedDataDetails item={item} />;
  const requiredControl = !hideRequiredControl && (
    <ElementRequired
      inline
      onRequiredChange={onRequiredChange}
      item={item}
      key={"element-required-" + item.id}
    />
  );

  return (
    <>
      {isRichText || isDynamicRow ? (
        <div className="my-4">
          <div className={cn(isDynamicRow && "mt-8 mb-2 px-4")}>
            <Question item={item} onQuestionChange={onQuestionChange} />
            {isDynamicRow && <ConditionalIndicator item={item} />}
          </div>

          <div className={cn(isDynamicRow && "mb-2")}>
            <SelectedElement
              key={`item-${item.id}-${translationLanguagePriority}`}
              item={item}
              elIndex={elIndex}
              formId={formId}
            />
          </div>
          {isRichText && <ConditionalIndicator item={item} />}
        </div>
      ) : (
        <div data-id={item.id}>
          <div className="flex text-sm">
            <div className="laptop:mt-0 mt-4 w-full">
              <Question
                item={item}
                onQuestionChange={onQuestionChange}
                describedById={describedById}
              />
              <ConditionalIndicator item={item} />
            </div>
          </div>

          <div className="mb-4 text-sm">
            <div>
              <QuestionDescription item={item} describedById={describedById} />
              <SelectedElement
                item={item}
                elIndex={elIndex}
                formId={formId}
                requiredControl={requiredControl}
              />
              {autocompleteDetails}
              {managedDataDetails}

              {maxLength && (
                <div className="disabled pointer-events-none">
                  {t("maxCharacterLength")}
                  {maxLength}
                </div>
              )}
              {maxWords && (
                <div className="disabled pointer-events-none">
                  {t("maxWordLength")}
                  {maxWords}
                </div>
              )}
              {hasCustomRegex && (
                <div className="text-sm text-slate-500">{t("moreDialog.customRegex.label")}</div>
              )}

              {isAddressComplete && (
                <div>
                  <div>
                    {!isCanadianOnly && (
                      <div className="mt-5 cursor-not-allowed rounded-sm bg-gray-100 p-2 text-slate-600">
                        {t("addElementDialog.addressComplete.country")}
                      </div>
                    )}
                    <div className="mt-5 cursor-not-allowed rounded-sm bg-gray-100 p-2 text-slate-600">
                      {t("addElementDialog.addressComplete.street.label")}
                    </div>
                    <div className="mt-5 cursor-not-allowed rounded-sm bg-gray-100 p-2 text-slate-600">
                      {t("addElementDialog.addressComplete.city")}
                    </div>
                    <div className="mt-5 cursor-not-allowed rounded-sm bg-gray-100 p-2 text-slate-600">
                      {isCanadianOnly && t("addElementDialog.addressComplete.components.province")}
                      {!isCanadianOnly &&
                        t("addElementDialog.addressComplete.components.provinceOrState")}
                    </div>
                    <div className="mt-5 cursor-not-allowed rounded-sm bg-gray-100 p-2 text-slate-600">
                      {isCanadianOnly &&
                        t("addElementDialog.addressComplete.components.postalCode")}
                      {!isCanadianOnly &&
                        t("addElementDialog.addressComplete.components.postalCodeOrZip")}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
