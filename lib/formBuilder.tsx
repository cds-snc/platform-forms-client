"use client";

import React, { ReactElement, type JSX, useContext } from "react";
import { logMessage } from "@lib/logger";
import {
  Description,
  Dropdown,
  DynamicGroup,
  FileInput,
  FormGroup,
  Label,
  MultipleChoiceGroup,
  RichText,
  TextArea,
  TextInput,
  NumberInput,
  ConditionalWrapper,
  Combobox,
  FormattedDate,
  StarRating,
} from "@clientComponents/forms";
import {
  FormElement,
  FormElementTypes,
  HTMLTextInputTypeAttribute,
  PropertyChoices,
  PublicFormRecord,
  Responses,
  Response,
} from "@lib/types";
import { getLocalizedProperty, LocalizedElementProperties, type Language } from "@lib/utils";
import { managedData } from "@lib/managedData";
import { AddressComplete } from "@clientComponents/forms/AddressComplete/AddressComplete";
import { DateFormat } from "@clientComponents/forms/FormattedDate/types";
import { isNumberInput, isFieldResponseValid, valueMatchesType, hasValue } from "@gcforms/core";
import { useTranslation } from "@i18n/client";
import { formatFieldError } from "@lib/validation/formatErrors";
import { FormikContext, setIn } from "formik";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";
import { filterShownElements } from "@lib/formContext";

// This function is used for select/radio/checkbox i18n change of form labels
function getLocaleChoices(choices: Array<PropertyChoices> | undefined, lang: Language) {
  try {
    if (!choices || !choices.length) {
      return [];
    }

    return choices.map((choice) => {
      return choice[lang];
    });
  } catch (err) {
    logMessage.error(err as Error);
    throw err;
  }
}

// This function renders the form elements with passed in properties.
function _buildForm(
  element: FormElement,
  lang: Language,
  textValidation: Pick<React.ComponentProps<typeof TextInput>, "validate" | "getValidationResult">
): ReactElement {
  const id = element.subId ?? element.id;

  let choices =
    element.properties && element.properties.choices
      ? getLocaleChoices(element.properties.choices, lang)
      : [];

  // allow a bilingual translation - match entry from one language to another
  let allManagedChoices: PropertyChoices[] | undefined;

  // Retrieve managed data from static json file if specified
  if (element.properties.managedChoices) {
    if (Array.isArray(element.properties.managedChoices)) {
      // Handle multiple managed data files - merge and sort alphabetically
      allManagedChoices = [];
      element.properties.managedChoices.forEach((dataFile) => {
        const data = managedData[dataFile];
        const fileChoices = data ? getLocaleChoices(data, lang) : [];
        choices = choices.concat(fileChoices);
        if (data) {
          allManagedChoices!.push(...data);
        }
      });
      choices.sort((a, b) => a.localeCompare(b, lang));
    } else {
      // Backwards compatibility for single managed data file
      const dataFile = element.properties.managedChoices;
      const data = managedData[dataFile];
      choices = data ? getLocaleChoices(data, lang) : [];
      allManagedChoices = data;
    }
  }

  const subElements =
    element.properties && element.properties.subElements ? element.properties.subElements : [];

  const isRequired: boolean = element.properties.validation
    ? element.properties.validation.required
    : false;

  const labelText =
    element.properties[getLocalizedProperty(LocalizedElementProperties.TITLE, lang)]?.toString();
  const labelComponent = labelText ? (
    <Label
      key={`label-${id}`}
      id={`label-${id}`}
      htmlFor={`${id}`}
      className={isRequired ? "required" : ""}
      required={isRequired}
      validation={element.properties.validation}
      group={["radio", "checkbox", "starRating"].indexOf(element.type) !== -1}
      // See #7944
      includeRequiredInAccessibleName={
        element.type !== FormElementTypes.radio && element.type !== FormElementTypes.starRating
      }
      lang={lang}
    >
      {labelText}
    </Label>
  ) : null;

  const textType: Exclude<HTMLTextInputTypeAttribute, "number"> =
    element.properties?.validation?.type &&
    ["email", "name", "password", "search", "tel", "url"].includes(
      element.properties.validation.type
    )
      ? (element.properties.validation.type as Exclude<HTMLTextInputTypeAttribute, "number">)
      : "text";

  const spellCheck =
    element.properties?.autoComplete &&
    [
      "email",
      "name",
      "tel",
      "given-name",
      "additional-name",
      "family-name",
      "address-line1",
      "address-level2",
      "address-level1",
      "postal-code",
    ].includes(element.properties?.autoComplete)
      ? false
      : undefined;

  const placeHolderPerLocale =
    element.properties[getLocalizedProperty(LocalizedElementProperties.PLACEHOLDER, lang)];
  const placeHolder = placeHolderPerLocale ? placeHolderPerLocale.toString() : "";

  const descriptionPerLocale =
    element.properties[getLocalizedProperty(LocalizedElementProperties.DESCRIPTION, lang)];
  const description = descriptionPerLocale ? descriptionPerLocale.toString() : "";

  const sortOrder = element.properties.sortOrder ? element.properties.sortOrder.toString() : "none";

  switch (element.type) {
    case FormElementTypes.textField:
    case FormElementTypes.numberInput:
      // Render NumberInputs with backwards compatibility
      // for legacy number inputs that were stored as
      // text fields with validation.type "number"
      if (isNumberInput(element)) {
        return (
          <div className="focus-group gcds-input-wrapper">
            {labelComponent}
            {description && <Description id={`${id}`}>{description}</Description>}
            <NumberInput
              id={`${id}`}
              name={`${id}`}
              required={isRequired}
              ariaDescribedBy={description ? `desc-${id}` : undefined}
              placeholder={placeHolder.toString()}
              allowNegativeNumbers={element.properties.allowNegativeNumbers}
              stepCount={element.properties.stepCount}
              currencyCode={element.properties.currencyCode}
              useThousandsSeparator={element.properties.useThousandsSeparator}
              minValue={element.properties.validation?.minValue}
              maxValue={element.properties.validation?.maxValue}
              lang={lang}
            />
          </div>
        );
      }
      return (
        <div className="focus-group gcds-input-wrapper">
          {labelComponent}
          {description && <Description id={`${id}`}>{description}</Description>}
          <TextInput
            {...textValidation}
            questionLabel={labelText}
            type={textType}
            spellCheck={spellCheck}
            id={`${id}`}
            name={`${id}`}
            required={isRequired}
            ariaDescribedBy={description ? `desc-${id}` : undefined}
            placeholder={placeHolder.toString()}
            autoComplete={element.properties.autoComplete?.toString()}
            maxLength={element.properties.validation?.maxLength}
            lang={lang}
          />
        </div>
      );
    case FormElementTypes.textArea:
      return (
        <div className="focus-group gcds-textarea-wrapper">
          {labelComponent}
          {description && <Description id={`${id}`}>{description}</Description>}
          <TextArea
            {...textValidation}
            questionLabel={labelText}
            id={`${id}`}
            name={`${id}`}
            required={isRequired}
            ariaDescribedBy={description ? `desc-${id}` : undefined}
            placeholder={placeHolder.toString()}
            maxLength={element.properties.validation?.maxLength}
            maxWords={element.properties.validation?.maxWords}
            lang={lang}
          />
        </div>
      );
    case FormElementTypes.checkbox: {
      const checkboxItems = choices.map((choice, index) => {
        return {
          key: `${id}.${index}`,
          id: `${id}.${index}`,
          name: `${id}`,
          label: choice,
          // See #7944
          required: isRequired && element.properties.validation?.all === true,
        };
      });

      return (
        <FormGroup name={`${id}`}>
          {labelComponent}
          {description && <Description id={`${id}`}>{description}</Description>}
          <MultipleChoiceGroup
            id={`${id}`}
            type={FormElementTypes.checkbox}
            name={`${id}`}
            choicesProps={checkboxItems}
            ariaDescribedBy={description ? `desc-${id}` : undefined}
          />
        </FormGroup>
      );
    }
    case FormElementTypes.radio: {
      const radioItems = choices.map((choice, index) => {
        return {
          key: `${id}.${index}`,
          id: `${id}.${index}`,
          name: `${id}`,
          label: choice,
          required: isRequired,
        };
      });

      return (
        <FormGroup name={`${id}`}>
          {labelComponent}
          {description && <Description id={`${id}`}>{description}</Description>}
          <MultipleChoiceGroup
            id={`${id}`}
            type={FormElementTypes.radio}
            name={`${id}`}
            choicesProps={radioItems}
            ariaDescribedBy={description ? `desc-${id}` : undefined}
          />
        </FormGroup>
      );
    }
    case FormElementTypes.starRating: {
      const numberOfStars = element.properties.numberOfStars ?? 5;
      return (
        <FormGroup name={`${id}`}>
          {labelComponent}
          {description && <Description id={`${id}`}>{description}</Description>}
          <StarRating
            id={`${id}`}
            name={`${id}`}
            required={isRequired}
            ariaDescribedBy={description ? `desc-${id}` : undefined}
            numberOfStars={numberOfStars}
            lang={lang}
          />
        </FormGroup>
      );
    }
    case FormElementTypes.dropdown:
      return (
        <div className="focus-group">
          {labelComponent}
          {description && <Description id={`${id}`}>{description}</Description>}
          <Dropdown
            id={`${id}`}
            sortOrder={sortOrder}
            name={`${id}`}
            ariaDescribedBy={description ? `desc-${id}` : undefined}
            choices={choices}
            lang={lang}
            required={isRequired}
          />
        </div>
      );
    case FormElementTypes.richText:
      return <RichText>{description}</RichText>;
    case FormElementTypes.fileInput:
      return (
        <div className="focus-group">
          {labelText && (
            <Label
              key={`label-${id}`}
              id={`label-${id}`}
              className={isRequired ? "required" : ""}
              required={isRequired}
              lang={lang}
              htmlFor={`${id}`}
            >
              {labelText}
            </Label>
          )}
          {description && <Description id={`desc-${id}`}>{description}</Description>}
          <FileInput
            id={`${id}`}
            name={`${id}`}
            ariaDescribedBy={description ? `desc-${id}` : `label-${id}`}
            fileType={element.properties.fileType}
            required={isRequired}
            lang={lang}
          />
        </div>
      );
    case FormElementTypes.dynamicRow: {
      let rowTitle: string | undefined = undefined;
      let addButtonText: string | undefined = undefined;
      let removeButtonText: string | undefined = undefined;

      // Noting "legacy" form elements do not have the dynamicRow property
      // The "placeHolder" is used as the row label
      const props = element.properties.dynamicRow;

      if (typeof props !== "undefined") {
        const rowTitleProp = getLocalizedProperty(LocalizedElementProperties.ROW_TITLE, lang);
        const addButtonProp = getLocalizedProperty(
          LocalizedElementProperties.ADD_BUTTON_TEXT,
          lang
        ) as "addButtonTextEn" | "addButtonTextFr";
        const removeButtonProp = getLocalizedProperty(
          LocalizedElementProperties.REMOVE_BUTTON_TEXT,
          lang
        ) as "removeButtonTextEn" | "removeButtonTextFr";

        rowTitle = props[rowTitleProp];
        addButtonText = props[addButtonProp];
        removeButtonText = props[removeButtonProp];
      }

      return (
        <DynamicGroup
          name={`${id}`}
          title={labelText}
          description={description}
          rowLabel={rowTitle ? rowTitle : placeHolder}
          addButtonText={addButtonText}
          removeButtonText={removeButtonText}
          rowElements={subElements}
          lang={lang}
          maxNumberOfRows={element.properties.maxNumberOfRows}
        />
      );
    }
    case FormElementTypes.combobox: {
      return (
        <div className="focus-group">
          {labelComponent}
          {description && <Description id={`${id}`}>{description}</Description>}
          <Combobox
            strictValue={element.properties.strictValue}
            id={`${id}`}
            name={`${id}`}
            ariaDescribedBy={description ? `desc-${id}` : undefined}
            className="relative"
            choices={choices}
            allChoices={allManagedChoices}
            lang={lang}
            key={`${id}-${lang}`}
          />
        </div>
      );
    }
    case FormElementTypes.addressComplete: {
      const addressComponents = element.properties.addressComponents;
      return (
        <div className="focus-group">
          <AddressComplete
            label={labelText}
            id={`${id}`}
            name={`${id}`}
            ariaDescribedBy={description}
            key={`${id}-${lang}`}
            splitAddress={addressComponents?.splitAddress}
            canadianOnly={addressComponents?.canadianOnly}
            required={isRequired}
            lang={lang}
          />
        </div>
      );
    }
    case FormElementTypes.formattedDate: {
      return (
        <div className="focus-group">
          <FormattedDate
            label={labelText}
            description={description}
            id={`${id}`}
            name={`${id}`}
            required={isRequired}
            dateFormat={
              element.properties.dateFormat
                ? (element.properties.dateFormat as DateFormat)
                : undefined
            }
            autocomplete={element.properties.autoComplete}
            lang={lang}
          />
        </div>
      );
    }
    default:
      return <></>;
  }
}

/**
 * DynamicForm calls this function to build the entire form, from JSON
 * getRenderedForm
 * @param formRecord
 * @param language
 */
export const getRenderedForm = (formRecord: PublicFormRecord, language: Language) => {
  return formRecord.form.layout
    .map((item: number) => {
      const element = formRecord.form.elements.find((element: FormElement) => element.id === item);
      if (element) {
        return <GenerateElement key={element.id} element={element} language={language} />;
      }
    })
    .filter((element): element is JSX.Element => typeof element !== "undefined");
};

/**
 * getFormInitialValues calls this function to set the initial value for an element
 * @param element
 * @param language
 */
const _getElementInitialValue = (element: FormElement, language: Language): Response => {
  switch (element.type) {
    // Radio and dropdown resolve to string values
    case FormElementTypes.radio:
    case FormElementTypes.starRating:
    case FormElementTypes.dropdown:
    case FormElementTypes.combobox:
    case FormElementTypes.formattedDate:
    case FormElementTypes.textField:
    case FormElementTypes.numberInput:
    case FormElementTypes.textArea:
    case FormElementTypes.addressComplete:
      return "";
    case FormElementTypes.checkbox:
      return [];
    case FormElementTypes.fileInput:
      return { name: null, size: null, content: null };
    case FormElementTypes.dynamicRow: {
      const dynamicRowInitialValue: Responses =
        element.properties.subElements?.reduce((accumulator, currentValue, currentIndex) => {
          const subElementID = `${currentIndex}`;
          const richTextElements: FormElementTypes[] = [FormElementTypes.richText];
          if (!richTextElements.includes(currentValue.type)) {
            accumulator[subElementID] = _getElementInitialValue(currentValue, language);
          }
          return accumulator;
        }, {} as Responses) ?? {};
      return [dynamicRowInitialValue];
    }
    default:
      throw `Initial value for component ${element.type} is not handled`;
  }
};

/**
 * DynamicForm calls this function to set the initial form values
 * getFormInitialValues
 * @param formRecord
 * @param language
 */
export const getFormInitialValues = (
  formRecord: PublicFormRecord,
  language: Language
): Responses => {
  if (!formRecord?.form) {
    return {};
  }

  const initialValues: Responses = {};

  const richTextElements: FormElementTypes[] = [FormElementTypes.richText];

  formRecord.form.elements
    .filter((element) => !richTextElements.includes(element.type))
    .forEach((element: FormElement) => {
      initialValues[element.id] = _getElementInitialValue(element, language);
    });

  // Used to track the current group dynamically
  initialValues.currentGroup = "";

  return initialValues;
};

export const mergeFormValuesWithInitialValues = (
  formRecord: PublicFormRecord,
  language: Language,
  values: Responses
): Responses => {
  const initialValues = getFormInitialValues(formRecord, language);
  const filteredValues = Object.fromEntries(
    Object.entries(values).filter(([key]) => key in initialValues)
  );

  return {
    ...initialValues,
    ...filteredValues,
  };
};

type GenerateElementProps = {
  element: FormElement;
  language: Language;
  isTestMode?: boolean;
};
export const GenerateElement = (props: GenerateElementProps): React.ReactElement => {
  const { element, language, isTestMode } = props;
  const { t } = useTranslation("common", { lng: language });
  const formik = useContext(FormikContext);
  const { formRecord } = useGCFormsContext();
  const name = String(element.subId ?? element.id);

  const getValidationResult = (value: unknown) => {
    const error = element.properties.validation ? isFieldResponseValid(value, element) : null;
    if (error) return error;

    // Text fields also need the type checks used during whole-form validation
    return typeof value === "string" && hasValue(value)
      ? (valueMatchesType(value, element.type, element)?.error ?? null)
      : null;
  };

  const generatedElement = _buildForm(element, language, {
    getValidationResult,
    validate: (value) => {
      const currentValues = setIn(formik.values, name, value);

      // Formik runs field validators on Continue and Submit too, even for hidden inputs.
      // Only return errors for questions that are visible on the current page.
      const visible = filterShownElements(
        formRecord,
        currentValues,
        currentValues.currentGroup as string
      ).some((candidate) => String(candidate.id) === name.split(".")[0]);

      // Question is hidden or outside the current page
      if (!visible) return undefined;

      const error = getValidationResult(value);

      // for repeating fields, convert the zero-based row index into a human-friendly number
      const row = element.subId ? Number(name.split(".")[1]) + 1 : undefined;

      if (error && !Array.isArray(error) && !("fields" in error)) {
        return formatFieldError(error, element, language, t, row);
      }

      // No field error
      return undefined;
    },
  });

  if (isTestMode) {
    return generatedElement;
  }

  return (
    <ConditionalWrapper
      element={element}
      rules={element.properties.conditionalRules || null}
      lang={language}
    >
      {generatedElement}
    </ConditionalWrapper>
  );
};
