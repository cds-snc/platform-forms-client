"use client";
import React from "react";
import { FormElementTypes, ValidationInputType } from "@lib/types";
import { useTranslation } from "@i18n/client";

import { CheckIcon } from "@serverComponents/icons";
import { ShortAnswer, Options, SubOptions, RichText, SubElement } from "./elements";
import { ElementOption, FormElementWithIndex } from "@lib/types/form-builder-types";
import { useElementOptions } from "@lib/hooks/form-builder/useElementOptions";
import { StarRatingSelector } from "./elements/StarRatingSelector";
import { DateElement } from "./elements/DateElement";
import { DateFormat } from "@clientComponents/forms/FormattedDate/types";
import { hasInlineRequiredControl } from "./hasInlineRequiredControl";

const filterSelected = (
  item: FormElementWithIndex,
  currentSelectedItem: ElementOption,
  elementOptions: ElementOption[]
) => {
  /**
   * Attestation is a special case. It is a checkbox, but it has a special validation type.
   * We want to check for that validation type and return the attestation type if it exists.
   */
  if (item.properties.validation?.all) {
    const selected = elementOptions.filter((item) => item.id === FormElementTypes.attestation);
    return selected && selected.length ? selected[0] : currentSelectedItem;
  }

  /**
   * If the item has an autoComplete property, set selected item to its corresponding pseudo-type
   */
  if (item.properties.autoComplete) {
    const autoCompleteValue = item.properties.autoComplete;
    const selected = elementOptions.filter((item) => item.id === autoCompleteValue);
    return selected && selected.length ? selected[0] : currentSelectedItem;
  }
  return currentSelectedItem;
};

export const useGetSelectedOption = (item: FormElementWithIndex): ElementOption => {
  const elementOptions = useElementOptions();

  const validationType = item.properties?.validation?.type;
  const type = item.type;

  let selectedType: FormElementTypes | ValidationInputType = type;

  if (!type) {
    return elementOptions[1];
  } else if (type === FormElementTypes.numberInput) {
    // numberInput elements map to the "number" element option in the dialog
    selectedType = "number";
  } else if (type === "textField") {
    /**
     * Email, phone, and date fields are specialized text field types.
     * That is to say, their "type" is "textField" but they have specalized validation "type"s.
     * So if we have a "textField", we want to first check properties.validation.type to see if
     * it is a true Short Answer, or one of the other types.
     * The exceptions are validationType === "text" and validationType === "custom", for which
     * we want to return "textField" since "custom" is not a distinct element option.
     */
    selectedType =
      validationType && validationType !== "text" && validationType !== "custom"
        ? validationType
        : type;
  }

  const selected = elementOptions.filter((item) => item.id === selectedType);

  const filteredItem = filterSelected(
    item,
    selected && selected.length ? selected[0] : elementOptions[1],
    elementOptions
  );

  // For non-standard types, we want to set the id to the type as the type isn't avaliable in the elementOptions
  if (selectedType === "email") {
    filteredItem.id = "textField";
  } else if (selectedType === "date") {
    filteredItem.id = "date";
  }

  return filteredItem;
};

export const SelectedElement = ({
  item,
  elIndex = -1,
  formId,
  requiredControl,
}: {
  item: FormElementWithIndex;
  elIndex: number;
  formId: string;
  requiredControl?: React.ReactNode;
}) => {
  const { t } = useTranslation("form-builder");
  let element = null;

  const selected = useGetSelectedOption(item);
  const fieldTypeLabel = (children: React.ReactNode, testId?: string) => {
    return (
      <ShortAnswer data-testid={testId} trailingContent={requiredControl}>
        {children}
      </ShortAnswer>
    );
  };
  const shouldRenderRequiredInline = hasInlineRequiredControl(selected.id, elIndex);

  switch (selected.id) {
    case "textField":
      element = fieldTypeLabel(t("shortAnswerText"));
      break;
    case "richText":
      element = <RichText id={item.id} elIndex={item.index} />;
      break;
    case "textArea":
      element = fieldTypeLabel(t("longAnswerText"));
      break;
    case "fileInput":
      element = fieldTypeLabel(t("addElementDialog.fileInput.title"));
      break;
    case "radio":
      if (elIndex !== -1) {
        element = <SubOptions item={item} />;
      } else {
        element = (
          <>
            {fieldTypeLabel(t("addElementDialog.radio.title"))}
            <Options item={item} formId={formId} />
          </>
        );
      }
      break;
    case FormElementTypes.starRating:
      element = (
        <>
          {fieldTypeLabel(t("addElementDialog.starRating.title"))}
          <StarRatingSelector item={item} />
        </>
      );
      break;
    case "checkbox":
      if (elIndex !== -1) {
        element = <SubOptions item={item} />;
      } else {
        element = (
          <>
            {fieldTypeLabel(
              <div className="flex items-center">
                <CheckIcon />
                <span className="ml-2 text-lg">{t("addElementDialog.checkbox.title")}</span>
              </div>
            )}
            <Options item={item} formId={formId} />
          </>
        );
      }
      break;
    case "dropdown":
      if (elIndex !== -1) {
        element = <SubOptions item={item} />;
      } else {
        const sortOrder = item.properties.sortOrder;
        const sortOptions = sortOrder ? t(`sortOptions.${sortOrder}`) : t("sortOptions.none");
        element = (
          <>
            {fieldTypeLabel(t("addElementDialog.dropdown.title"))}
            <div className="inline-block text-sm text-slate-600">
              <span className="mr-2 inline-block">{t("sortOptions.label")}</span>
              {sortOptions}
            </div>
            {!item.properties.managedChoices && <Options item={item} formId={formId} />}
          </>
        );
      }
      break;
    case "combobox":
      if (elIndex !== -1) {
        element = (
          <>
            {fieldTypeLabel(
              <>
                {t("addElementDialog.combobox.title")}

                {item.properties.strictValue && (
                  <div className="ml-2 inline-block text-sm text-slate-600">
                    - {t("strictValue.description")}
                  </div>
                )}
              </>
            )}

            {!item.properties.managedChoices && <SubOptions item={item} />}
          </>
        );
      } else {
        element = (
          <>
            {fieldTypeLabel(
              <>
                {t("addElementDialog.combobox.title")}

                {item.properties.strictValue && (
                  <div className="ml-2 inline-block text-sm text-slate-600">
                    - {t("strictValue.description")}
                  </div>
                )}
              </>
            )}

            {!item.properties.managedChoices && <Options item={item} formId={formId} />}
          </>
        );
      }
      break;
    case "email":
      element = fieldTypeLabel("name@example.com", "email");
      break;
    case "phone":
      element = fieldTypeLabel("111-222-3333", "phone");
      break;
    case "date":
      element = fieldTypeLabel(
        <>
          <span>{t("addElementDialog.date.title")}</span>
          <span className="ml-2 inline-block text-sm text-slate-600">mm/dd/yyyy</span>
        </>,
        "date"
      );
      break;
    case "formattedDate":
      element = (
        <div className="flex items-start justify-between">
          <DateElement
            data-testid="formattedDate"
            dateFormat={
              item.properties.dateFormat ? (item.properties.dateFormat as DateFormat) : undefined
            }
          />
          {requiredControl && <div className="mt-4">{requiredControl}</div>}
        </div>
      );
      break;
    case "number":
      element = fieldTypeLabel("0123456789", "number");
      break;
    case "dynamicRow":
      element = <SubElement item={item} elIndex={item.index} formId={formId} />;
      break;
    case "attestation":
      element = (
        <>
          {fieldTypeLabel(t("addElementDialog.attestation.title"))}
          <Options item={item} formId={formId} />
        </>
      );
      break;
    case "addressComplete":
      element = fieldTypeLabel(t("addElementDialog.addressComplete.title"));
      break;
    default:
      element = null;
  }

  return (
    <>
      {element}
      {requiredControl && !shouldRenderRequiredInline && (
        <div className="flex justify-end">{requiredControl}</div>
      )}
    </>
  );
};
