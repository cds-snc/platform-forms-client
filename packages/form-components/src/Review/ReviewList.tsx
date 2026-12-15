import type { ReactElement, ReactNode } from "react";
import type { Language } from "../types";
import type { ReviewSection } from "./helpers";
import { ReviewItemFactory } from "./ReviewItemFactory";
import { getReviewLabels, type ReviewLabels } from "./labels";

export type RenderReviewEditButton = (options: {
  id: string;
  title?: ReactNode;
  theme: "link" | "secondary";
  description?: ReactNode;
}) => ReactElement;

export interface ReviewListProps {
  reviewItems: ReviewSection[];
  language: Language;
  startSectionTitle?: ReactNode;
  labels?: ReviewLabels;
  renderEditButton?: RenderReviewEditButton;
}

export function ReviewList({
  reviewItems,
  language,
  startSectionTitle,
  labels = getReviewLabels(language),
  renderEditButton,
}: ReviewListProps) {
  return (
    <div className="my-16">
      {reviewItems.map((section) => {
        const title = section.id === "start" ? (startSectionTitle ?? section.title) : section.title;
        return (
          <div key={section.id} className="mb-10 rounded-lg border-2 border-slate-400 px-6 py-4">
            <h3 className="text-slate-700">
              {renderEditButton
                ? renderEditButton({ id: section.id, title, theme: "link" })
                : title}
            </h3>
            <div className="mb-10 ml-1 break-words whitespace-pre-line">
              {section.formItems.map((item) => (
                <ReviewItemFactory
                  key={`${item.element?.id}-${item.label}`}
                  item={item}
                  language={language}
                  labels={labels}
                />
              ))}
            </div>
            {renderEditButton?.({
              id: section.id,
              theme: "secondary",
              description: title,
            })}
          </div>
        );
      })}
    </div>
  );
}
