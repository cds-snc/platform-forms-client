"use client";

import { useEffect, useRef } from "react";
import { recordPublicFormEngagement } from "@lib/formAnalyticsActions";
import { logMessage } from "@lib/logger";

const recordOncePerSession = async (
  formId: string,
  event: "start" | "resume",
  isPreview: boolean
) => {
  const key = `gcforms:analytics:${formId}:${event}`;
  if (sessionStorage.getItem(key)) return;

  await recordPublicFormEngagement(formId, event, isPreview);
  sessionStorage.setItem(key, "1");
};

export const useFormAnalytics = ({
  formId,
  isPublished,
  isPreview,
  started,
  resumed,
}: {
  formId: string;
  isPublished: boolean;
  isPreview: boolean;
  started: boolean;
  resumed: boolean;
}) => {
  const startRecorded = useRef(false);
  const resumeRecorded = useRef(false);

  useEffect(() => {
    if (!started || !isPublished || isPreview || startRecorded.current) return;

    startRecorded.current = true;
    recordOncePerSession(formId, "start", isPreview).catch((error) =>
      logMessage.error(`Could not record form start analytics: ${(error as Error).message}`)
    );
  }, [formId, isPreview, isPublished, started]);

  useEffect(() => {
    if (!resumed || !isPublished || isPreview || resumeRecorded.current) return;

    resumeRecorded.current = true;
    recordOncePerSession(formId, "resume", isPreview).catch((error) =>
      logMessage.error(`Could not record form resume analytics: ${(error as Error).message}`)
    );
  }, [formId, isPreview, isPublished, resumed]);
};
