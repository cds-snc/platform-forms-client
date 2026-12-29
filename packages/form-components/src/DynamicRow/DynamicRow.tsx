"use client";
import React, { useEffect, createRef, useMemo, useRef, useState } from "react";
import { cn } from "../utils";
import { useFormField as useField } from "../adapters/form";
import { GenerateElement } from "../renderer";
import type { ManagedChoices } from "../renderer";
import { FormElement, FormElementTypes, Language } from "@gcforms/types";
import { Description } from "../Description/Description";
import { Button } from "../adapters/ui";
import { useTranslation } from "../i18n";
import { announce } from "../announcer";
import { getElementInitialValue } from "../initialValues";
import type { Responses } from "../types";

interface DynamicGroupProps {
  name: string;
  title?: string;
  description?: string;
  rowLabel?: string;
  addButtonText?: string;
  removeButtonText?: string;
  rowElements: Array<FormElement>;
  lang: Language;

  className?: string;
  error?: boolean;
  value?: string;
  maxNumberOfRows?: number;
  managedChoices?: ManagedChoices;
}

interface DynamicRowProps {
  elements: Array<FormElement>;
  lang: Language;
  name: string;
  managedChoices?: ManagedChoices;
}

const DynamicRow = (props: DynamicRowProps) => {
  const { name, elements, lang, managedChoices } = props;
  const rowGroup = elements.map((subItem, subIndex) => {
    const element = { ...subItem, subId: `${name}.${subIndex}` };
    return (
      <GenerateElement
        key={element.subId}
        element={element}
        language={lang}
        managedChoices={managedChoices}
      />
    );
  });

  return <div>{rowGroup}</div>;
};

export const DynamicGroup = (props: DynamicGroupProps): React.ReactElement => {
  const {
    className,
    title,
    description,
    rowLabel = "Item",
    error,
    rowElements,
    lang,
    addButtonText,
    removeButtonText,
    maxNumberOfRows,
    managedChoices,
  } = props;
  const [field, , helpers] = useField<Responses[]>(props);

  // Helper function to create initial values for a new row
  const createInitialRowValue = () => {
    const initialValue: Responses = {};
    rowElements.forEach((element, index) => {
      // Initialize each field with an empty string to prevent controlled/uncontrolled warnings
      if (element.type !== FormElementTypes.richText) {
        initialValue[index] = getElementInitialValue(element);
      }
    });
    return initialValue;
  };

  // Ensure field.value is always a non-empty array to prevent controlled/uncontrolled switching
  // and to ensure there's always at least one row to display
  const fieldValue =
    Array.isArray(field.value) && field.value.length > 0 ? field.value : [createInitialRowValue()]; // Initialize with proper field defaults

  const rows = Array.from({ length: fieldValue.length }, () => rowElements);
  const rowRefs = useMemo(
    () => Array.from({ length: fieldValue.length }, () => createRef<HTMLFieldSetElement>()),
    [fieldValue.length]
  );
  const focusedRow = useRef<number | null>(null);
  const [rowVersions, setRowVersions] = useState<number[]>([]);

  // Compute this value directly instead of using state
  const hasReachedMaxNumberOfRows = maxNumberOfRows ? rows.length >= maxNumberOfRows : false;

  const { t } = useTranslation();

  useEffect(() => {
    if (focusedRow.current !== null) {
      try {
        rowRefs[focusedRow.current]?.current?.querySelector("legend")?.focus();
        rowRefs[focusedRow.current]?.current?.scrollIntoView();
        focusedRow.current = null;
      } catch (e) {
        // no-op
      }
    }

    // When rows are added or deleted run the useEffect again to focus on the new row
  }, [rowRefs, rows.length]);

  const addRow = () => {
    if (hasReachedMaxNumberOfRows) return;
    // Set the newly added row's initial value with proper defaults for all fields
    const newValue = [...fieldValue];
    newValue.push(createInitialRowValue()); // Push an object with proper field defaults
    helpers.setValue(newValue);
    // Do not subtract one because the rows state has not yet updated its length when this is called
    focusedRow.current = rows.length;
    // Let an AT user know a new repeating set was added
    announce(t("dynamicRow.addedMessage", { rowTitle: title, count: rows.length + 1 }));
  };

  const deleteRow = (index: number) => {
    // Remove the row and its adapter metadata when supported.
    const newValues = [...fieldValue];
    newValues.splice(index, 1);
    if (index < newValues.length) {
      // Shifted fields have new positional names; reset their local component state.
      setRowVersions((versions) => {
        const next = [...versions];
        for (let i = index; i < newValues.length; i++) {
          next[i] = (next[i] ?? 0) + 1;
        }
        return next;
      });
    }
    if (helpers.removeItem) {
      helpers.removeItem(index);
    } else {
      helpers.setValue(newValues);
    }
    focusedRow.current = index > 0 ? index - 1 : 0;
    // Let an AT user know a new repeating set was removed
    announce(
      t("dynamicRow.removedMessage", {
        rowTitle: title,
        count: index > 0 ? index + 1 : 0,
      })
    );
  };

  const classes = cn("gc-form-group", { "gc-form-group--error": error }, className);

  const addButtonLabel = addButtonText || t("dynamicRow.add") + " " + rowLabel;
  const deleteButtonLabel = removeButtonText || t("dynamicRow.delete") + " " + rowLabel;

  return (
    <div id={field.name} data-testid={`formGroup-${field.name}`} className={classes} tabIndex={0}>
      {title && <div className="gcds-label">{title}</div>}
      {description && <Description id={`${field.name}-desc`}>{description}</Description>}
      {rows.map((row, index) => {
        return (
          <fieldset
            key={`${field.name}.${index}`}
            id={`${field.name}.${index}`}
            className="gc-item-row"
            data-testid={`dynamic-row-${index + 1}`}
            ref={rowRefs[index]}
          >
            <legend tabIndex={-1}>
              {rowLabel ? rowLabel : "Item"}
              {((maxNumberOfRows && maxNumberOfRows != 1) || !maxNumberOfRows) &&
                ` - ${index + 1} `}
            </legend>
            <DynamicRow
              key={`${field.name}.${index}.${rowVersions[index] ?? 0}`}
              elements={row}
              name={`${field.name}.${index}`}
              lang={lang}
              managedChoices={managedChoices}
            />
            <div className="mb-4">
              {!hasReachedMaxNumberOfRows && index === rows.length - 1 && (
                <Button
                  theme="secondary"
                  className="mr-4"
                  onClick={addRow}
                  dataTestId={`add-row-button-${field.name}`}
                >
                  {`${addButtonLabel}`}
                </Button>
              )}
              {rows.length > 1 && (
                <Button
                  theme="destructive"
                  onClick={() => deleteRow(index)}
                  dataTestId={`delete-row-button-${field.name}.${index}`}
                >
                  {`${deleteButtonLabel} ${index + 1}`}
                </Button>
              )}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
};
