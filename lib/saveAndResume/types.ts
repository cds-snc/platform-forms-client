import { type ReviewSection } from "@gcforms/form-components";
import { type Language } from "@lib/types/form-builder-types";
import { type BrandProperties } from "@lib/types";

export interface HTMLProps {
  language: Language;
  host?: string;
  type: "confirm" | "progress";
  formTitle: string;
  formId: string;
  formResponse: string;
  brand?: BrandProperties | null;
  reviewItems: ReviewSection[];
  startSectionTitle: string;
  submissionId?: string;
  submissionDate?: string;
}
