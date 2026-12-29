import { safeJSONParse } from "@lib/utils";
import { FormItem } from "../helpers";
import { getFormattedDateFromObject } from "@clientComponents/forms/FormattedDate/utils";
import { DateFormat, DateObject } from "@clientComponents/forms/FormattedDate/types";
import { BaseElement } from "./BaseElement";

export const FormattedDate = ({
  formItem,
}: {
  formItem: FormItem | undefined;
}): React.ReactElement => {
  if (!formItem) {
    return <></>;
  }

  const formattedDateKeyValues = safeJSONParse(formItem.values as string) as DateObject;

  if (!formattedDateKeyValues) {
    return <BaseElement formItem={formItem} />;
  }

  // Use the form author's configured format, not the answer's JSON key order.
  // Note: Legacy answers may have keys ordered by which date part was entered first.
  const formattedDateFormat = (formItem.element?.properties.dateFormat ??
    "YYYY-MM-DD") as DateFormat;
  const formattedDate = getFormattedDateFromObject(formattedDateFormat, formattedDateKeyValues);
  const formItemAsDate = {
    ...formItem,
    values: formattedDate,
  } as FormItem;

  return <BaseElement formItem={formItemAsDate} />;
};
