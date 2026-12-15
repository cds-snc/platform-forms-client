import { type Language } from "@lib/types/form-builder-types";
import { type FormValues } from "@gcforms/types";
import { getValuesWithMatchedIds, getVisibleGroupsBasedOnValuesRecursive } from "@gcforms/core";
import { useGCFormsContext } from "@lib/hooks/useGCFormContext";
import { focusHeadingBySelector } from "@lib/client/clientHelpers";
import { ReviewPage } from "@gcforms/form-components";

export const Review = ({ language }: { language: Language }): React.ReactElement | null => {
  const { groups, getValues, formRecord, setGroup } = useGCFormsContext();
  const formValues: void | FormValues = getValues();

  if (!formValues || !groups) throw new Error("Form values or groups are missing");

  const valuesWithMatchedIds = getValuesWithMatchedIds(formRecord.form.elements, formValues);
  const groupHistoryIds = getVisibleGroupsBasedOnValuesRecursive(
    formRecord,
    valuesWithMatchedIds,
    "start"
  );

  return (
    <ReviewPage
      formRecord={formRecord}
      formValues={formValues}
      groupHistoryIds={groupHistoryIds}
      language={language}
      onEdit={(groupId) => {
        setGroup(groupId);
        focusHeadingBySelector(["form h2", "h1"]);
      }}
    />
  );
};
