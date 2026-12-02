import { type GroupsType } from "@gcforms/types";
import { getLocalizedProperty, , } from "@lib/utils";
import { Language } from "@gcforms/types";
import {LocalizedElementProperties} from "@lib/types/form-builder-types"

export type GroupTitleProps = {
  groups: GroupsType;
  groupId: string | null;
  language: Language;
};

export const getGroupTitle = ({ groups, groupId, language }: GroupTitleProps) => {
  if (!groupId) return "";
  return (
    groups?.[groupId]?.[getLocalizedProperty(LocalizedElementProperties.TITLE, language)] || ""
  );
};
