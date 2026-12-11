import { Responses, PublicFormRecord, GroupsType, FormValues } from "@gcforms/types";
import { validateFieldResponse } from "./validation/validateFieldResponse";
import type { ValidationErrors } from "./validation/validationErrorTypes";
import { inGroup } from "./helpers";
import { checkVisibilityRecursive } from "./visibility";
import { type ValueMatchErrors, type SubElementTypeMismatch } from "./validation/valueMatchesType";
import { hasMalformedResponse } from "./validation/responseShape";

/*
 Wrapper function to validate form responses - to ensure signature consistency  for validateOnSubmit
 this allows passing in currentGroup vs adding the currentGroup to values beforehand
*/
export const validate = ({
  values,
  currentGroup,
  formRecord,
}: {
  values: Responses;
  currentGroup: string;
  formRecord: PublicFormRecord;
}) => {
  values.currentGroup = currentGroup;

  const errors = validateOnSubmit(values, {
    formRecord,
  });
  return errors;
};

/**
 * validateOnSubmit is called for form submission validation
 * @param values
 * @param props
 */
export const validateOnSubmit = (
  values: Responses,
  props: {
    formRecord: PublicFormRecord;
  }
): ValidationErrors => {
  const { errors } = validateVisibleElements(values, props);
  return errors;
};

export const validateVisibleElements = (
  values: Responses,
  props: {
    formRecord: PublicFormRecord;
  }
): {
  errors: ValidationErrors;
  visibility: Map<string, boolean>;
  valueMatchErrors: ValueMatchErrors;
  hasMalformedPayload: boolean;
} => {
  const errors: ValidationErrors = {};
  const visibilityMap = new Map<string, boolean>();
  const valueMatchErrors: ValueMatchErrors = {};
  let hasMalformedPayload = false;

  for (const formElement of props.formRecord.form.elements) {
    const responseValue = values[formElement.id];

    const currentGroup = values.currentGroup as string;
    const groups = props.formRecord.form.groups as GroupsType;

    if (
      groups &&
      currentGroup !== "" &&
      groups[currentGroup] &&
      !inGroup(currentGroup, formElement.id, groups)
    ) {
      // skip validation if the element is not in the current group
      continue;
    }

    const isVisible = checkVisibilityRecursive(props.formRecord, formElement, values as FormValues);

    // If the form element is not visible, skip validation
    if (!isVisible) {
      continue;
    }

    visibilityMap.set(String(formElement.id), isVisible);

    if (hasMalformedResponse(responseValue, formElement)) {
      hasMalformedPayload = true;
    }

    const {
      error,
      ruleError,
      typeMismatch: matched,
    } = validateFieldResponse(responseValue, formElement);
    if (error) {
      errors[formElement.id] = error;
    }

    if (matched?.error && matched.details) {
      valueMatchErrors[formElement.id] = matched.details;

      // Rule errors take priority over type errors.
      if (!ruleError) {
        if (Array.isArray(matched.details)) {
          // Build errors UI display for dynamic rows
          const groupErrors: ValidationErrors[] = [];
          const detailsArray = matched.details as SubElementTypeMismatch[];
          detailsArray.forEach((detail) => {
            if (!groupErrors[detail.rowIndex]) {
              groupErrors[detail.rowIndex] = {};
            }

            groupErrors[detail.rowIndex] = {
              ...groupErrors[detail.rowIndex],
              [detail.responseKey]: matched.error,
            };
          });

          errors[formElement.id] = groupErrors;
        } else {
          errors[formElement.id] = matched.error;
        }
      }
    }
  }

  return { errors, visibility: visibilityMap, valueMatchErrors, hasMalformedPayload };
};
