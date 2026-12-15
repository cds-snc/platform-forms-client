import { ReviewItem } from "@gcforms/form-components";
import { Answer } from "@lib/responseDownloadFormats/types";

export const newLineToHtml = (html: ReviewItem["values"] | Answer[][]): string => {
  if (!html) {
    return "-";
  }

  if (typeof html !== "string") {
    return String(html);
  }

  return html.replace(/\n/g, "<br />");
};
