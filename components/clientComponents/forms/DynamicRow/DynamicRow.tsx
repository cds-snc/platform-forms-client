/* eslint-disable react-hooks/refs */
"use client";
import React, { useState, useEffect, createRef, useRef } from "react";
import { cn } from "@lib/utils";
import { FieldArray, useField, getIn, setIn, type FieldArrayRenderProps } from "formik";
import { GenerateElement } from "@lib/formBuilder";
import { FormElement, FormElementTypes, Language } from "@gcforms/types";
import { Description } from "@clientComponents/forms";
import { Button } from "@clientComponents/globals";
import { useTranslation } from "@i18n/client";
import { announce } from "@gcforms/announce";
import { isFieldResponseValid } from "@gcforms/core";
import { formatElementError } from "@lib/validation/formatErrors";

// Only update messages that match our validator's output and leave other errors unchanged
const refreshKnownErrors = (existing: unknown, previous: unknown, next: unknown): unknown => {
  if (previous === undefined || next === undefined) return existing;
  if (typeof existing === "string") {
    return existing === previous ? next : existing;
  }
  if (existing && typeof existing === "object") {
    return Object.fromEntries(
      Object.entries(existing).map(([key, value]) => [
        key,
        refreshKnownErrors(value, getIn(previous, key), getIn(next, key)),
      ])
    );
  }
  return existing;
};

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
}

interface DynamicRowProps {
  elements: Array<FormElement>;
  lang: Language;
  name: string;
}

const DynamicRow = (props: DynamicRowProps) => {
  const { name, elements, lang } = props;
  const rowGroup = elements.map((subItem, subIndex) => {
    // Each row needs its own field path without changing the shared definition.
    const element = { ...subItem, subId: `${name}.${subIndex}` };
    return <GenerateElement key={subIndex} element={element} language={lang} />;
  });

  return <div>{rowGroup}</div>;
};

export const DynamicGroup = (props: DynamicGroupProps): React.ReactElement => {
  return (
    <FieldArray name={props.name} validateOnChange={false}>
      {(arrayHelpers) => <DynamicGroupFields {...props} arrayHelpers={arrayHelpers} />}
    </FieldArray>
  );
};

const DynamicGroupFields = (
  props: DynamicGroupProps & { arrayHelpers: FieldArrayRenderProps }
): React.ReactElement => {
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
    arrayHelpers,
  } = props;
  const [field] = useField(props.name);

  // Helper function to create initial values for a new row
  const createInitialRowValue = () => {
    const initialValue: Record<string, string> = {};
    rowElements.forEach((element, index) => {
      // Initialize each field with an empty string to prevent controlled/uncontrolled warnings
      if (element.type !== FormElementTypes.richText) {
        initialValue[index.toString()] = "";
      }
    });
    return initialValue;
  };

  // Ensure field.value is always a non-empty array to prevent controlled/uncontrolled switching
  // and to ensure there's always at least one row to display
  const fieldValue =
    Array.isArray(field.value) && field.value.length > 0 ? field.value : [createInitialRowValue()]; // Initialize with proper field defaults

  // Keep row IDs the same after a deletion so React doesn't swap inputs between rows
  // and trigger validation as though someone edited them
  const [rows, setRows] = useState(() => Array.from({ length: fieldValue.length }, (_, i) => i));
  const nextRowId = useRef(fieldValue.length);
  const initialized = useRef(false);
  const rowRefs = useRef<Array<React.RefObject<HTMLFieldSetElement | null>>>(
    Array.from({ length: fieldValue.length }, () => createRef<HTMLFieldSetElement>())
  );
  const focusedRow = useRef<number | null>(null);

  // Compute this value directly instead of using state
  const hasReachedMaxNumberOfRows = maxNumberOfRows ? rows.length >= maxNumberOfRows : false;

  const { t } = useTranslation("common", { lng: lang });

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      if (!Array.isArray(field.value) || field.value.length === 0) {
        arrayHelpers.push(createInitialRowValue());
      }
    }
  });

  useEffect(() => {
    if (focusedRow.current !== null) {
      try {
        rowRefs.current[focusedRow.current].current?.querySelector("legend")?.focus();
        rowRefs.current[focusedRow.current].current?.scrollIntoView();
        focusedRow.current = null;
      } catch (e) {
        // no-op
      }
    }

    // When rows are added or deleted run the useEffect again to focus on the new row
  }, [rows.length]);

  const addRow = () => {
    if (hasReachedMaxNumberOfRows) return;
    // Set the newly added row's initial value with proper defaults for all fields
    arrayHelpers.push(createInitialRowValue());
    // Add the new row to the rows state
    setRows([...rows, nextRowId.current++]);
    // Add a new ref to the rowRefs state
    rowRefs.current.push(createRef<HTMLFieldSetElement>());
    // Do not subtract one because the rows state has not yet updated its length when this is called
    focusedRow.current = rows.length;
    // Let an AT user know a new repeating set was added
    announce(t("dynamicRow.addedMessage", { rowTitle: title, count: rows.length + 1 }));
  };

  const deleteRow = (index: number) => {
    // Remove the value from the formik state
    arrayHelpers.remove(index);

    // This runs after remove, using the shifted values and errors before React renders.
    arrayHelpers.form.setFormikState((state) => {
      let errors = state.errors;
      const values = getIn(state.values, field.name);
      for (let rowIndex = index; rowIndex < values.length; rowIndex++) {
        rowElements.forEach((element, subIndex) => {
          const path = `${field.name}.${rowIndex}.${subIndex}`;

          const existing = getIn(errors, path);
          if (!existing || !element.properties.validation) return;

          const result = isFieldResponseValid(values[rowIndex][subIndex], element);
          if (!result) return;

          // The row moved up one position: compare against its old entry number, then use the new one.
          const previous = formatElementError(result, element, lang, t, rowIndex + 2);
          const next = formatElementError(result, element, lang, t, rowIndex + 1);
          errors = setIn(errors, path, refreshKnownErrors(existing, previous, next));
        });
      }
      return { ...state, errors };
    });

    // Remove the row from the rows state
    setRows((prevState) => {
      const newState = [...prevState];
      newState.splice(index, 1);
      return newState;
    });
    // Remove ref from the rowRefs state
    rowRefs.current.splice(index, 1);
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
      {Array.isArray(field.value) &&
        field.value.length > 0 &&
        rows.map((row, index) => {
          return (
            <fieldset
              key={row}
              id={`${field.name}.${index}`}
              className="gc-item-row"
              data-testid={`dynamic-row-${index + 1}`}
              ref={rowRefs.current[index]}
            >
              <legend tabIndex={-1}>
                {rowLabel ? rowLabel : "Item"}
                {((maxNumberOfRows && maxNumberOfRows != 1) || !maxNumberOfRows) &&
                  ` - ${index + 1} `}
              </legend>
              <DynamicRow elements={rowElements} name={`${field.name}.${index}`} lang={lang} />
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
