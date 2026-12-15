"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "../i18n";

export const SUBMIT_PROGRESS_EVENT = "submit-progress";

export interface SubmitProgressDetail {
  progress?: number;
  message?: string;
}

export const dispatchSubmitProgress = (detail: SubmitProgressDetail) => {
  if (typeof document === "undefined") return;
  document.dispatchEvent(new CustomEvent(SUBMIT_PROGRESS_EVENT, { detail }));
};

export const getPercentage = (value: number) => Math.max(0, Math.min(100, Math.round(value * 100)));

export function ProgressBar({ progress }: { progress: number }) {
  const value = Math.max(0, Math.min(100, progress));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-300">
      <div
        className="h-full bg-indigo-500 transition-all duration-300"
        style={{ width: `${value}%` }}
        role="progressbar"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={value}
      />
      <div className="sr-only" aria-live="polite">
        {value}%
      </div>
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center">
      <svg
        className="size-8 animate-spin text-indigo-500"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden={label ? undefined : true}
        aria-label={label}
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M21 12a9 9 0 0 0-9-9v3a6 6 0 0 1 6 6h3Z"
        />
      </svg>
    </div>
  );
}

function SubmissionIcon() {
  return (
    <svg
      width="124"
      height="123"
      viewBox="0 0 124 123"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="13.5"
        y="13"
        width="97"
        height="97"
        rx="7"
        fill="#F0EEFC"
        stroke="#1B00C2"
        strokeWidth="6"
      />
      {[39.87, 62.53, 85.19].map((cy) => (
        <g key={cy}>
          <circle cx="38.31" cy={cy} r="7.21" fill="#1B00C2" />
          <rect
            x="49.64"
            y={cy - 5.25}
            width="43.26"
            height="10.3"
            rx="5.15"
            fill="#1B00C2"
            fillOpacity="0.5"
          />
        </g>
      ))}
    </svg>
  );
}

export interface SubmitProgressProps {
  spinner?: boolean;
  progress?: number;
  message?: string;
  eventName?: string;
  icon?: ReactNode;
}

export function SubmitProgress({
  spinner = true,
  progress,
  message,
  eventName = SUBMIT_PROGRESS_EVENT,
  icon = <SubmissionIcon />,
}: SubmitProgressProps) {
  const { t } = useTranslation("common");
  const [eventState, setEventState] = useState<SubmitProgressDetail | null>(null);
  const text = eventState?.message ?? message ?? t("submitProgress.text");
  const progressValue = eventState?.progress ?? progress;
  const currentProgress = progressValue === undefined ? undefined : getPercentage(progressValue);
  const showSpinner = currentProgress === undefined && spinner;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const listener = (event: Event) =>
      setEventState((event as CustomEvent<SubmitProgressDetail>).detail);
    document.addEventListener(eventName, listener);
    return () => document.removeEventListener(eventName, listener);
  }, [eventName]);

  return (
    <div
      id="react-hydration-loader"
      data-id="submission-progress-loader"
      data-testid="loading-spinner"
      role="status"
      className="flex flex-col items-center justify-center gap-2"
    >
      {icon}
      <div className="w-full">
        <div className="mx-4 mb-3 font-bold">{text}</div>
        {showSpinner ? (
          <Spinner label={t("submitProgress.spinner")} />
        ) : (
          <ProgressBar progress={currentProgress ?? 0} />
        )}
      </div>
    </div>
  );
}
