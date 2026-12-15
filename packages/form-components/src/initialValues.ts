import { FormElementTypes } from "@gcforms/types";
import type { FormElement, Response, Responses } from "./types";

export function getElementInitialValue(element: FormElement): Response {
  switch (element.type) {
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
    case FormElementTypes.attestation:
      return [];
    case FormElementTypes.fileInput:
      return { name: null, size: null, content: null };
    case FormElementTypes.dynamicRow: {
      const row = (element.properties.subElements ?? []).reduce<Responses>(
        (values, subElement, index) => {
          if (subElement.type !== FormElementTypes.richText) {
            values[index] = getElementInitialValue(subElement);
          }
          return values;
        },
        {}
      );
      return [row];
    }
    default:
      throw new Error(`Initial value for component ${element.type} is not handled`);
  }
}
