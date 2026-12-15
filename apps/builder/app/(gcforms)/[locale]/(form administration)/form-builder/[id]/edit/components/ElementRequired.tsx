"use client";
import React from "react";
import { useTranslation } from "@i18n/client";

import { Checkbox } from "@formBuilder/components/shared/MultipleChoice";
import { FormElementWithIndex } from "@lib/types/form-builder-types";

export const ElementRequired = ({
  item,
  onRequiredChange,
  inline = false,
}: {
  item: FormElementWithIndex;
  onRequiredChange: (itemId: number, checked: boolean) => void;
  inline?: boolean;
}) => {
  const { t } = useTranslation("form-builder");
  const allRequired = item.properties.validation?.all;
  const checked = item.properties.validation?.required;

  return (
    <div className={inline ? "[&>div>label]:pt-1.25!" : "mt-5 [&>div>label]:pt-1.25!"}>
      <Checkbox
        disabled={item.properties.validation?.all}
        id={`required-${item.id}-id`}
        value={`required-${item.id}-value-` + checked}
        defaultChecked={checked}
        key={`required-${item.id}` + checked}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          if (!e.target) {
            return;
          }
          onRequiredChange(item.id, e.target.checked);
        }}
        label={allRequired ? t("allRequired") : t("required")}
      />
    </div>
  );
};
