"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  checkVisibilityRecursive,
  formHasGroups,
  getValuesWithMatchedIds,
  getVisibleGroupsBasedOnValuesRecursive,
  inGroup,
  mapIdsToValues,
} from "@gcforms/core";
import type {
  FormProperties,
  FormValues,
  GroupsType,
  Language,
  PublicFormRecord,
} from "@gcforms/types";
import { getLocalizedProperty } from "../utils";
import { LocalizedElementProperties } from "../types";

export const ReservedGroupIds = {
  START: "start",
  REVIEW: "review",
  END: "end",
} as const;

const getNextAction = (groups: GroupsType, groupId: string, matchedIds: string[]) => {
  if (groupId === ReservedGroupIds.END) return "";
  if (groupId === ReservedGroupIds.REVIEW) return ReservedGroupIds.END;

  let nextAction = groups[groupId]?.nextAction ?? "";
  if (nextAction === ReservedGroupIds.END) nextAction = ReservedGroupIds.REVIEW;
  if (!Array.isArray(nextAction)) return nextAction;

  return (
    nextAction.find(({ choiceId }) => matchedIds.includes(choiceId))?.groupId ??
    nextAction.find(({ choiceId }) => choiceId.includes("catch-all"))?.groupId ??
    ""
  );
};

export interface FormFlowContextValue {
  formRecord: PublicFormRecord;
  groups: GroupsType;
  currentGroup: string | null;
  setGroup: (groupId: string | null) => void;
  getValues: () => FormValues;
  updateValues: (values: FormValues) => void;
  visibleElementIds: Set<string> | null;
  hasNextAction: (groupId: string) => boolean;
  handleNextAction: () => string | null;
  getPreviousGroup: (groupId: string) => string;
  getGroupTitle: (groupId: string | null, language: Language) => string;
  isOffBoard: (groupId: string) => boolean;
  groupHistory: () => string[];
}

const FormFlowContext = createContext<FormFlowContextValue | null>(null);

export function FormFlowProvider({
  children,
  formRecord,
  initialValues = {},
  values,
  initialGroup = ReservedGroupIds.START,
}: {
  children: ReactNode;
  formRecord: PublicFormRecord;
  initialValues?: FormValues;
  values?: FormValues;
  initialGroup?: string;
}) {
  const groups = useMemo(
    () => (formHasGroups(formRecord.form) ? (formRecord.form.groups ?? {}) : {}),
    [formRecord]
  );
  const valuesRef = useRef<FormValues>(values ?? initialValues);
  const [storedValues, setStoredValues] = useState<FormValues>(values ?? initialValues);
  const [currentGroup, setCurrentGroup] = useState<string | null>(initialGroup);
  const effectiveValues = values ?? storedValues;
  const visibleElementIds = useMemo(
    () =>
      new Set(
        formRecord.form.elements
          .filter(
            (element) =>
              (Object.keys(groups).length === 0 ||
                !currentGroup ||
                inGroup(currentGroup, element.id, groups)) &&
              checkVisibilityRecursive(formRecord, element, effectiveValues)
          )
          .map(({ id }) => String(id))
      ),
    [currentGroup, effectiveValues, formRecord, groups]
  );

  const getVisibleGroupIds = useCallback(
    (values = valuesRef.current) =>
      getVisibleGroupsBasedOnValuesRecursive(
        formRecord,
        getValuesWithMatchedIds(formRecord.form.elements, values),
        ReservedGroupIds.START
      ),
    [formRecord]
  );

  const updateValues = useCallback(
    (nextValues: FormValues) => {
      valuesRef.current = nextValues;
      if (values === undefined) setStoredValues(nextValues);
    },
    [values]
  );

  useEffect(() => {
    updateValues(values ?? valuesRef.current);
  }, [updateValues, values]);

  const handleNextAction = useCallback(() => {
    if (!currentGroup) return null;
    const visibleParentIds = new Set(
      formRecord.form.elements
        .filter(
          (element) =>
            inGroup(currentGroup, element.id, groups) &&
            checkVisibilityRecursive(formRecord, element, valuesRef.current)
        )
        .map(({ id }) => String(id))
    );
    const matchedIds = mapIdsToValues(formRecord.form.elements, valuesRef.current).filter((id) =>
      visibleParentIds.has(id.split(".")[0])
    );
    const nextGroup = getNextAction(groups, currentGroup, matchedIds);
    if (nextGroup && typeof nextGroup === "string") {
      setCurrentGroup(nextGroup);
      return nextGroup;
    }
    return null;
  }, [currentGroup, formRecord, groups]);

  const value = useMemo<FormFlowContextValue>(
    () => ({
      formRecord,
      groups,
      currentGroup,
      setGroup: setCurrentGroup,
      getValues: () => effectiveValues,
      updateValues,
      visibleElementIds,
      hasNextAction: (groupId) => Boolean(groups[groupId]?.nextAction),
      handleNextAction,
      getPreviousGroup: (groupId) => {
        const history = getVisibleGroupIds();
        const index = history.indexOf(groupId);
        return index > 0 ? history[index - 1] : groupId;
      },
      getGroupTitle: (groupId, language) =>
        groupId
          ? String(
              groups[groupId]?.[getLocalizedProperty(LocalizedElementProperties.TITLE, language)] ??
                ""
            )
          : "",
      isOffBoard: (groupId) => groups[groupId]?.nextAction === "exit",
      groupHistory: () => getVisibleGroupIds(),
    }),
    [
      currentGroup,
      effectiveValues,
      formRecord,
      getVisibleGroupIds,
      groups,
      handleNextAction,
      updateValues,
      visibleElementIds,
    ]
  );

  return <FormFlowContext.Provider value={value}>{children}</FormFlowContext.Provider>;
}

export function useFormFlow() {
  const context = useContext(FormFlowContext);
  if (!context) {
    throw new Error("Form navigation components require FormFlowProvider.");
  }
  return context;
}

export const useOptionalFormFlow = () => useContext(FormFlowContext);

export const formHasReviewPage = (form: PublicFormRecord | FormProperties | null | undefined) => {
  if (!form) return false;
  const properties = "form" in form ? form.form : form;
  return (
    formHasGroups(properties) &&
    Array.isArray(properties.groupsLayout) &&
    properties.groupsLayout.length > 0
  );
};
