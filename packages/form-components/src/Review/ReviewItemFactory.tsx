import { FormElementTypes } from "@gcforms/types";
import type { AddressElements, FileInputResponse } from "../types";
import type { DateObject } from "../FormattedDate/types";
import { getFormattedDateFromObject } from "../FormattedDate/utils";
import { getFormattedStarRatingFromObject } from "../StarRating/utils";
import { formatNumberForDisplay } from "../NumberInput/utils";
import { safeJSONParse } from "../utils";
import { bytesToKbOrMbString } from "../utils/fileSize";
import type { ReviewItem } from "./helpers";
import { getReviewDynamicRows } from "./helpers";
import type { Language } from "../types";
import { getReviewLabels, type ReviewLabels } from "./labels";

function Definition({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <dl className="mb-8">
      <dt className="mb-2 font-bold">{label}</dt>
      <dd className="whitespace-pre-line">{children}</dd>
    </dl>
  );
}

function FileReviewItem({
  item,
  language,
  labels,
}: {
  item: ReviewItem;
  language: Language;
  labels: ReviewLabels;
}) {
  const file = item.values as FileInputResponse;
  if (!file?.name || !file.size || file.size < 0) {
    return <Definition label={item.label}>-</Definition>;
  }
  const { size, unit } = bytesToKbOrMbString(file.size, language);
  return (
    <Definition label={item.label}>
      {file.name} ({size} {labels.fileUnits[unit]})
    </Definition>
  );
}

function DateReviewItem({ item }: { item: ReviewItem }) {
  const date =
    typeof item.values === "string"
      ? safeJSONParse<DateObject>(item.values)
      : (item.values as DateObject);
  return (
    <Definition label={item.label}>
      {date
        ? getFormattedDateFromObject(Object.keys(date).join("-") as "YYYY-MM-DD", date)
        : String(item.values)}
    </Definition>
  );
}

function AddressReviewItem({ item, labels }: { item: ReviewItem; labels: ReviewLabels }) {
  const address =
    typeof item.values === "string"
      ? safeJSONParse<AddressElements>(item.values)
      : (item.values as unknown as AddressElements);
  if (!address) return <Definition label={item.label}>-</Definition>;

  const canadianOnly = item.element?.properties.addressComponents?.canadianOnly;
  const addressLabels: Array<[keyof AddressElements, string]> = [
    ["streetAddress", labels.address.streetAddress],
    ["city", labels.address.city],
    ["province", canadianOnly ? labels.address.province : labels.address.provinceOrState],
    ["postalCode", canadianOnly ? labels.address.postalCode : labels.address.postalCodeOrZip],
  ];
  if (!canadianOnly) addressLabels.push(["country", labels.address.country]);

  return (
    <div className="mb-8">
      <h4>{item.label}</h4>
      {addressLabels.map(([key, label]) => (
        <Definition key={key} label={label}>
          {address[key]}
        </Definition>
      ))}
    </div>
  );
}

export function ReviewItemFactory({
  item,
  language,
  labels = getReviewLabels(language),
}: {
  item: ReviewItem;
  language: Language;
  labels?: ReviewLabels;
}) {
  if ((item.values as FileInputResponse)?.content !== undefined) {
    return <FileReviewItem item={item} language={language} labels={labels} />;
  }

  switch (item.type) {
    case FormElementTypes.dynamicRow: {
      const section = getReviewDynamicRows(item, language);
      if (!Array.isArray(section.values)) return null;
      return (
        <div>
          <h4>{section.label}</h4>
          {(section.values as ReviewItem[]).map((row, index) => (
            <div className="mt-12 mb-10" key={`${row.element?.id}-${index}`}>
              <h5 className="mb-8">{row.label}</h5>
              {(row.values as ReviewItem[]).map((child, childIndex) => (
                <ReviewItemFactory
                  key={`${child.element?.id}-${childIndex}`}
                  item={child}
                  language={language}
                  labels={labels}
                />
              ))}
            </div>
          ))}
        </div>
      );
    }
    case FormElementTypes.fileInput:
      return <FileReviewItem item={item} language={language} labels={labels} />;
    case FormElementTypes.formattedDate:
      return <DateReviewItem item={item} />;
    case FormElementTypes.starRating:
      return (
        <Definition label={item.label}>
          {getFormattedStarRatingFromObject(item.values as string, language)}
        </Definition>
      );
    case FormElementTypes.addressComplete:
    case FormElementTypes.address:
      return <AddressReviewItem item={item} labels={labels} />;
    case FormElementTypes.checkbox:
    case FormElementTypes.attestation:
      return (
        <Definition label={item.label}>
          {Array.isArray(item.values) && item.values.length > 0 ? (
            <ul className="list-none px-0">
              {item.values.map((value, index) => (
                <li key={`${String(value)}-${index}`} className="mb-4">
                  {String(value)}
                </li>
              ))}
            </ul>
          ) : (
            "-"
          )}
        </Definition>
      );
    case FormElementTypes.numberInput:
      return (
        <Definition label={item.label}>
          {item.values === ""
            ? "-"
            : formatNumberForDisplay(Number(item.values), language, {
                currencyCode: item.element?.properties.currencyCode,
                stepCount: item.element?.properties.stepCount,
                useThousandsSeparator: item.element?.properties.useThousandsSeparator,
              })}
        </Definition>
      );
    case FormElementTypes.richText:
      return null;
    default:
      return (
        <Definition label={item.label}>
          {" "}
          {String(item.values ?? "-")
            .split("\n")
            .map((line, index, lines) => (
              <span key={`${line}-${index}`}>
                {line}
                {index < lines.length - 1 && <br />}
              </span>
            ))}
        </Definition>
      );
  }
}
