"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "@i18n/client";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { getFormDesignMetrics } from "./designMetrics";

const chartColours = ["#26374a", "#7754b3", "#2d7b6f", "#c96b2c", "#4b78b8", "#a63d58"];

const mockRanges = {
  "7": {
    loads: 1248,
    starts: 936,
    submissions: 708,
    averageMinutes: 4.2,
    errors: 17,
    days: [132, 158, 147, 176, 169, 201, 214],
    english: 72,
    french: 28,
  },
  "30": {
    loads: 5286,
    starts: 3941,
    submissions: 3004,
    averageMinutes: 4.4,
    errors: 74,
    days: [610, 721, 683, 842, 756, 794, 880],
    english: 70,
    french: 30,
  },
};

type MockRange = keyof typeof mockRanges;

const numberFormatter = new Intl.NumberFormat("en-CA");

const Card = ({ label, value, detail }: { label: string; value: string; detail?: string }) => (
  <div className="rounded-lg border border-gray-300 bg-white p-5">
    <p className="mt-0 mb-2 text-sm font-bold text-slate-600">{label}</p>
    <p className="my-0 text-3xl font-bold text-slate-900">{value}</p>
    {detail && <p className="mt-2 mb-0 text-sm text-slate-600">{detail}</p>}
  </div>
);

const NotConnected = ({ children }: { children: React.ReactNode }) => (
  <div className="relative h-full">
    {children}
    <span
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
      role="img"
      aria-label="Not connected to live data"
    >
      <svg
        className="size-1/2 max-h-20 max-w-20 text-red-600 opacity-80"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <path d="M10 10L90 90M90 10L10 90" fill="none" stroke="currentColor" strokeWidth="10" />
      </svg>
    </span>
  </div>
);

export const Insights = () => {
  const { t } = useTranslation("form-builder");
  const { form, isPublished } = useTemplateStore((state) => ({
    form: state.form,
    isPublished: state.isPublished,
  }));
  const [range, setRange] = useState<MockRange>("30");
  const design = useMemo(() => getFormDesignMetrics(form), [form]);
  const performance = mockRanges[range];
  const completionRate = Math.round((performance.submissions / performance.starts) * 100);
  const errorRate = ((performance.errors / performance.submissions) * 100).toFixed(1);
  const requiredShare = design.questions
    ? Math.round((design.requiredQuestions / design.questions) * 100)
    : 0;
  const translatedShare = design.questions
    ? Math.round((design.translatedQuestions / design.questions) * 100)
    : 0;

  const elementChart = useMemo(() => {
    const total = design.elementTypes.reduce((sum, item) => sum + item.count, 0);

    const segments = design.elementTypes.slice(0, 5).map((item, index) => {
      const precedingCount = design.elementTypes
        .slice(0, index)
        .reduce((sum, precedingItem) => sum + precedingItem.count, 0);
      const start = (precedingCount / Math.max(total, 1)) * 100;
      const end = start + (item.count / Math.max(total, 1)) * 100;
      return `${chartColours[index]} ${start}% ${end}%`;
    });

    if (design.elementTypes.length > 5) {
      const visibleCount = design.elementTypes
        .slice(0, 5)
        .reduce((sum, item) => sum + item.count, 0);
      segments.push(`${chartColours[5]} ${(visibleCount / Math.max(total, 1)) * 100}% 100%`);
    }

    return segments.length
      ? `conic-gradient(${segments.join(",")})`
      : "conic-gradient(#e2e8f0 0% 100%)";
  }, [design.elementTypes]);

  const chartLabels = useMemo(() => {
    const firstFive = design.elementTypes.slice(0, 5);
    const other = design.elementTypes.slice(5).reduce((sum, item) => sum + item.count, 0);
    return other > 0 ? [...firstFive, { type: "other", count: other }] : firstFive;
  }, [design.elementTypes]);

  return (
    <main className="mr-6 max-w-7xl pb-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="my-0 mb-2 border-0">{t("insights.heading")}</h1>
          <p className="my-0 max-w-3xl text-lg">{t("insights.description")}</p>
        </div>
        {isPublished && (
          <NotConnected>
            <div
              className="flex rounded-lg border border-slate-400 bg-white p-1"
              aria-label={t("insights.dateRange")}
            >
              {(["7", "30"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={range === option}
                  onClick={() => setRange(option)}
                  className={`rounded px-4 py-2 text-sm font-bold ${
                    range === option ? "bg-indigo-700 text-white" : "bg-white text-slate-800"
                  }`}
                >
                  {t("insights.days", { count: Number(option) })}
                </button>
              ))}
            </div>
          </NotConnected>
        )}
      </div>

      {isPublished && (
        <section aria-labelledby="performance-heading" className="mb-10">
          <div className="mb-4">
            <h2 id="performance-heading" className="my-0">
              {t("insights.performance.title")}
            </h2>
          </div>
          <div className="tablet:grid-cols-2 laptop:grid-cols-3 grid gap-4">
            <NotConnected>
              <Card
                label={t("insights.performance.loads")}
                value={numberFormatter.format(performance.loads)}
              />
            </NotConnected>
            <NotConnected>
              <Card
                label={t("insights.performance.starts")}
                value={numberFormatter.format(performance.starts)}
                detail={`${Math.round((performance.starts / performance.loads) * 100)}% ${t(
                  "insights.performance.ofLoads"
                )}`}
              />
            </NotConnected>
            <NotConnected>
              <Card
                label={t("insights.performance.submissions")}
                value={numberFormatter.format(performance.submissions)}
                detail={`${completionRate}% ${t("insights.performance.completionRate")}`}
              />
            </NotConnected>
            <NotConnected>
              <Card
                label={t("insights.performance.averageTime")}
                value={`${performance.averageMinutes} ${t("insights.minutes")}`}
              />
            </NotConnected>
            <NotConnected>
              <Card
                label={t("insights.performance.language")}
                value={`${performance.english}% / ${performance.french}%`}
                detail={t("insights.performance.languageDetail")}
              />
            </NotConnected>
            <NotConnected>
              <Card
                label={t("insights.performance.errorRate")}
                value={`${errorRate}%`}
                detail={t("insights.performance.errors", {
                  count: performance.errors,
                })}
              />
            </NotConnected>
          </div>

          <NotConnected>
            <div className="mt-4 rounded-lg border border-gray-300 bg-white p-5">
              <h3 className="mt-0 text-lg">{t("insights.submissionsTrend")}</h3>
              <div
                className="flex h-44 items-end gap-3"
                aria-label={t("insights.submissionsTrend")}
              >
                {performance.days.map((value, index) => (
                  <div
                    key={`${range}-${index}`}
                    className="flex h-full flex-1 flex-col justify-end"
                  >
                    <div
                      className="min-h-2 rounded-t bg-indigo-600"
                      style={{
                        height: `${Math.max(8, (value / Math.max(...performance.days)) * 100)}%`,
                      }}
                      title={numberFormatter.format(value)}
                    />
                    <span className="mt-2 text-center text-xs text-slate-600">{index + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </NotConnected>
        </section>
      )}

      <section aria-labelledby="design-heading">
        <div className="mb-4">
          <h2 id="design-heading" className="my-0">
            {t("insights.design.title")}
          </h2>
          <p className="mt-2 mb-0 text-slate-600">{t("insights.design.description")}</p>
        </div>

        <div className="tablet:grid-cols-2 laptop:grid-cols-4 mb-4 grid gap-4">
          <Card label={t("insights.design.questions")} value={String(design.questions)} />
          <Card label={t("insights.design.pages")} value={String(design.pages)} />
          <Card
            label={t("insights.design.required")}
            value={`${requiredShare}%`}
            detail={`${design.requiredQuestions} ${t("insights.design.ofQuestions")}`}
          />
          <Card
            label={t("insights.design.estimatedTime")}
            value={`${design.estimatedMinutes.minimum}–${design.estimatedMinutes.maximum} ${t(
              "insights.minutes"
            )}`}
          />
        </div>

        <div className="laptop:grid-cols-2 grid gap-4">
          <div className="rounded-lg border border-gray-300 bg-white p-6">
            <h3 className="mt-0 text-lg">{t("insights.design.elementTypes")}</h3>
            <div className="flex flex-wrap items-center gap-8">
              <div
                className="relative size-44 shrink-0 rounded-full"
                style={{ background: elementChart }}
                role="img"
                aria-label={t("insights.design.elementTypes")}
              >
                <div className="absolute inset-8 flex items-center justify-center rounded-full bg-white text-center">
                  <span className="text-sm font-bold">
                    {design.elementTypes.reduce((sum, item) => sum + item.count, 0)}
                    <br />
                    {t("insights.design.elements")}
                  </span>
                </div>
              </div>
              <ul className="m-0 min-w-48 flex-1 list-none p-0">
                {chartLabels.map((item, index) => (
                  <li
                    key={item.type}
                    className="mb-2 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block size-3 rounded-sm"
                        style={{ backgroundColor: chartColours[index] }}
                      />
                      {t(`insights.elementNames.${item.type}`, { defaultValue: item.type })}
                    </span>
                    <strong>{item.count}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-gray-300 bg-white p-6">
            <h3 className="mt-0 text-lg">{t("insights.design.checklist")}</h3>
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-6 gap-y-4">
              <dt>{t("insights.design.translation")}</dt>
              <dd className="m-0 font-bold">{translatedShare}%</dd>
              <dt>{t("insights.design.conditional")}</dt>
              <dd className="m-0 font-bold">{design.conditionalQuestions}</dd>
              <dt>{t("insights.design.fileUploads")}</dt>
              <dd className="m-0 font-bold">{design.elementsWithFiles}</dd>
            </dl>
            <p className="mt-6 mb-0 border-l-4 border-indigo-700 pl-4 text-sm text-slate-700">
              {t("insights.design.estimateNote")}
            </p>
          </div>
        </div>
      </section>

      {!isPublished && (
        <aside className="mt-6 rounded-lg border-2 border-indigo-700 bg-indigo-50 p-5">
          <h2 className="mt-0 mb-2 text-lg text-indigo-950">{t("insights.publish.title")}</h2>
          <p className="my-0 text-slate-800">{t("insights.publish.description")}</p>
        </aside>
      )}
    </main>
  );
};
