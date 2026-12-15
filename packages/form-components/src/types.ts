export { FormElementTypes, FormStatus, SortOption } from "@gcforms/types";
export type {
  ConditionalRule,
  AddressComponents,
  AddressCompleteChoice,
  AddressCompleteLabels,
  AddressCompleteProps,
  AddressCompleteResult,
  AddressElements,
  FileInputResponse,
  FormElement,
  FormProperties,
  FormRecord,
  FormValues,
  Group,
  GroupsType,
  Language,
  PropertyChoices,
  PublicFormRecord,
  Responses,
  Response,
  ValidationProperties,
  ValidationInputType,
} from "@gcforms/types";

export interface InputFieldProps {
  id?: string;
  className?: string;
  name: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  ariaDescribedBy?: string;
  lang?: string;
}

export interface ChoiceFieldProps extends InputFieldProps {
  label: string;
}

export type HTMLTextInputTypeAttribute =
  "text" | "email" | "name" | "number" | "password" | "search" | "tel" | "url";

export const LocalizedElementProperties = {
  TITLE: "title",
  DESCRIPTION: "description",
  PLACEHOLDER: "placeholder",
  EXIT_URL: "exitUrl",
  ROW_TITLE: "rowTitle",
  ADD_BUTTON_TEXT: "addButtonText",
  REMOVE_BUTTON_TEXT: "removeButtonText",
} as const;
