"use client";

import type { ReactNode } from "react";
import type { FormValues, PublicFormRecord } from "../types";
import type { Language } from "../types";
import { Button } from "../adapters/ui";
import { useFormFlow } from "../adapters/flow";
import { useTranslation } from "../i18n";
import { getReviewItems } from "./helpers";
import { ReviewList } from "./ReviewList";
import type { ReviewLabels } from "./labels";

export interface ReviewPageProps {
  formRecord: PublicFormRecord;
  formValues: FormValues;
  language: Language;
  groupHistoryIds?: string[];
  title?: ReactNode;
  startSectionTitle?: ReactNode;
  onEdit?: (groupId: string) => void;
  editLabel?: ReactNode;
}

export function ReviewPage({
  formRecord,
  formValues,
  language,
  groupHistoryIds,
  title,
  startSectionTitle,
  onEdit,
  editLabel,
}: ReviewPageProps) {
  const { t } = useTranslation(["review", "common"]);
  const reviewItems = getReviewItems({ formRecord, formValues, language, groupHistoryIds });
  const labels: ReviewLabels = {
    address: {
      streetAddress: t("addressComponents.streetName", { lng: language }),
      city: t("addressComponents.city", { lng: language }),
      province: t("addressComponents.province", { lng: language }),
      postalCode: t("addressComponents.postalCode", { lng: language }),
      provinceOrState: t("addressComponents.provinceOrState", { lng: language }),
      postalCodeOrZip: t("addressComponents.postalCodeOrZip", { lng: language }),
      country: t("addressComponents.country", { lng: language }),
    },
    fileUnits: {
      bytes: t("input-validation.bytes", { lng: language }),
      KB: t("input-validation.KB", { lng: language }),
      MB: t("input-validation.MB", { lng: language }),
    },
  };

  return (
    <>
      <h2 tabIndex={-1}>{title ?? t("reviewForm", { lng: language })}</h2>
      <ReviewList
        reviewItems={reviewItems}
        language={language}
        startSectionTitle={startSectionTitle ?? t("logic.start", { lng: language })}
        labels={labels}
        renderEditButton={
          onEdit
            ? ({ id, title, theme, description }) => (
                <Button
                  theme={theme}
                  className="text-left leading-10"
                  dataTestId={`editButton-${id}`}
                  aria-description={typeof description === "string" ? description : undefined}
                  onClick={() => onEdit(id)}
                >
                  {title ?? editLabel ?? t("edit", { lng: language })}
                </Button>
              )
            : undefined
        }
      />
    </>
  );
}

export function FlowReviewPage({
  language,
  ...props
}: Omit<ReviewPageProps, "formRecord" | "formValues" | "groupHistoryIds"> & {
  language: Language;
}) {
  const flow = useFormFlow();
  return (
    <ReviewPage
      {...props}
      formRecord={flow.formRecord}
      formValues={flow.getValues()}
      groupHistoryIds={flow.groupHistory()}
      language={language}
    />
  );
}
