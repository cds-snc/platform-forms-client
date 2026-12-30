"use server";

import { AuthenticatedAction } from "@lib/actions";
import {
  getSubmissionAnalytics,
  SUBMISSION_ANALYTICS_RANGES,
  type SubmissionAnalyticsRange,
} from "@lib/formAnalytics";
import { authorization } from "@lib/privileges";

const isAnalyticsRange = (range: number): range is SubmissionAnalyticsRange =>
  SUBMISSION_ANALYTICS_RANGES.some((allowedRange) => range === allowedRange);

export const fetchSubmissionAnalytics = AuthenticatedAction(
  async (_, { formId, range }: { formId: string; range: number }) => {
    await authorization.canViewForm(formId);

    if (!isAnalyticsRange(range)) {
      throw new Error(`Unsupported analytics range: ${range}`);
    }

    return getSubmissionAnalytics({ formId, range });
  }
);
