import {
  checkVisibilityRecursive,
  getValuesWithMatchedIds,
  getVisibleGroupsBasedOnValuesRecursive,
} from "@gcforms/core";
import type {
  DateObject,
  FileInputResponse,
  FormElement,
  FormElementTypes,
  FormValues,
  Group,
  GroupsType,
  PublicFormRecord,
} from "@gcforms/types";
import { getLocalizedProperty } from "../utils";
import { LocalizedElementProperties, type Language } from "../types";

export type ReviewItemValue =
  | string
  | string[]
  | FileInputResponse
  | DateObject
  | Array<Record<string, unknown>>
  | ReviewItem[];

export interface ReviewItem {
  type?: FormElementTypes;
  label: string;
  values: ReviewItemValue;
  element?: FormElement;
}

export interface ReviewSection {
  id: string;
  name: string;
  title: string;
  formItems: ReviewItem[];
}

interface GroupWithElementIds {
  id: string;
  group: Group;
  elementIds: number[];
}

const filterShownElements = (formRecord: PublicFormRecord, values: FormValues) =>
  formRecord.form.elements.filter((element) =>
    checkVisibilityRecursive(formRecord, element, values)
  );

export const getGroupTitle = (groups: GroupsType, groupId: string | null, language: Language) => {
  if (!groupId) return "";
  return String(
    groups[groupId]?.[getLocalizedProperty(LocalizedElementProperties.TITLE, language)] ?? ""
  );
};

const getGroupsWithElementIds = (
  formRecord: PublicFormRecord,
  values: FormValues,
  groups: GroupsType,
  groupHistoryIds: string[]
): GroupWithElementIds[] => {
  const visibleElementIds = new Set(filterShownElements(formRecord, values).map(({ id }) => id));

  return groupHistoryIds
    .filter((groupId) => groupId !== "review")
    .map((groupId) => {
      const group = groups[groupId] ?? {};
      const elementIds = (group.elements ?? [])
        .map(Number)
        .filter((elementId) => visibleElementIds.has(elementId));
      return { id: groupId, group, elementIds };
    });
};

const createItems = (
  elements: Array<FormElement | undefined>,
  values: FormValues,
  language: Language
): ReviewItem[] =>
  elements
    .filter((element): element is FormElement => Boolean(element))
    .map((element) => ({
      type: element.type,
      label: String(
        element.properties[getLocalizedProperty(LocalizedElementProperties.TITLE, language)] ?? ""
      ),
      values: values[element.id] as ReviewItemValue,
      element,
    }));

export interface GetReviewItemsOptions {
  formRecord: PublicFormRecord;
  formValues: FormValues;
  language: Language;
  groupHistoryIds?: string[];
}

export const getReviewItems = ({
  formRecord,
  formValues,
  language,
  groupHistoryIds,
}: GetReviewItemsOptions): ReviewSection[] => {
  const groups = formRecord.form.groups ?? {};
  const valuesWithMatchedIds = getValuesWithMatchedIds(formRecord.form.elements, formValues);
  const history =
    groupHistoryIds ??
    getVisibleGroupsBasedOnValuesRecursive(formRecord, valuesWithMatchedIds, "start");

  return getGroupsWithElementIds(formRecord, formValues, groups, history)
    .map(({ id, group, elementIds }) => ({
      id,
      name: group.name ?? "",
      title: getGroupTitle(groups, id, language),
      formItems: createItems(
        elementIds.map((elementId) =>
          formRecord.form.elements.find((element) => element.id === elementId)
        ),
        formValues,
        language
      ),
    }))
    .filter(({ formItems }) => formItems.some(({ label }) => Boolean(label)));
};

export const getReviewDynamicRows = (item: ReviewItem, language: Language): ReviewItem => {
  const { element, values } = item;
  if (!element || !Array.isArray(values)) return item;

  const rowTitle =
    element.properties.dynamicRow?.[
      getLocalizedProperty(LocalizedElementProperties.ROW_TITLE, language)
    ] ?? item.label;
  const rows = values.map((row, rowIndex) => {
    const rowValues = row as unknown as Record<string, ReviewItemValue>;
    const items = (element.properties.subElements ?? []).flatMap((subElement, index) => {
      if (subElement.type === ("richText" as FormElementTypes)) return [];
      return [
        {
          type: subElement.type,
          label: String(
            subElement.properties[
              getLocalizedProperty(LocalizedElementProperties.TITLE, language)
            ] ?? ""
          ),
          values: rowValues[index],
          element: subElement,
        } as ReviewItem,
      ];
    });
    return {
      type: element.type,
      label: `${rowTitle} - ${rowIndex + 1}`,
      values: items,
      element,
    } as ReviewItem;
  });

  return { ...item, values: rows };
};
