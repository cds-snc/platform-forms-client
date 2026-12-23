import { getRedisInstance } from "@lib/integration/redisConnector";

export const SUBMISSION_ANALYTICS_RANGES = [7, 30] as const;
export type SubmissionAnalyticsRange = (typeof SUBMISSION_ANALYTICS_RANGES)[number];

export type SubmissionFailureCategory = "closed" | "captcha" | "validation" | "technical";

export type SubmissionAnalyticsDay = {
  date: string;
  starts: number;
  resumes: number;
  submissions: number;
  errors: number;
  completionSeconds: number;
  completedWithDuration: number;
  english: number;
  french: number;
};

export type SubmissionAnalytics = {
  starts: number;
  resumes: number;
  submissions: number;
  errors: number;
  averageMinutes: number | null;
  english: number;
  french: number;
  days: SubmissionAnalyticsDay[];
};

const ANALYTICS_RETENTION_SECONDS = 180 * 24 * 60 * 60;
const MAX_COMPLETION_SECONDS = 24 * 60 * 60;

const getUtcDate = (date: Date) => date.toISOString().slice(0, 10);

const getAnalyticsKey = (formId: string, date: string) => `analytics:form:${formId}:date:${date}`;

const getRangeDates = (days: number, now: Date) =>
  Array.from({ length: days }, (_, index) => {
    const date = new Date(now);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - (days - index - 1));
    return getUtcDate(date);
  });

const toSafeInteger = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : 0;
};

const throwPipelineError = (results: [Error | null, unknown][] | null) => {
  if (!results) throw new Error("Redis analytics pipeline did not return a result");

  const failure = results.find(([error]) => error)?.[0];
  if (failure) throw failure;
};

export const recordSubmissionSuccess = async ({
  formId,
  language,
  completionSeconds,
  now = new Date(),
}: {
  formId: string;
  language: string;
  completionSeconds?: number;
  now?: Date;
}) => {
  const redis = await getRedisInstance();
  const key = getAnalyticsKey(formId, getUtcDate(now));
  const pipeline = redis.pipeline();
  const normalizedDuration =
    completionSeconds !== undefined && Number.isFinite(completionSeconds)
      ? Math.min(MAX_COMPLETION_SECONDS, Math.max(0, Math.round(completionSeconds)))
      : undefined;

  pipeline.hincrby(key, "submissions", 1);
  pipeline.hincrby(key, language === "fr" ? "french" : "english", 1);
  if (normalizedDuration !== undefined && normalizedDuration > 0) {
    pipeline.hincrby(key, "completionSeconds", normalizedDuration);
    pipeline.hincrby(key, "completedWithDuration", 1);
  }
  pipeline.expire(key, ANALYTICS_RETENTION_SECONDS);
  throwPipelineError(await pipeline.exec());
};

export const recordSubmissionFailure = async ({
  formId,
  category,
  now = new Date(),
}: {
  formId: string;
  category: SubmissionFailureCategory;
  now?: Date;
}) => {
  const redis = await getRedisInstance();
  const key = getAnalyticsKey(formId, getUtcDate(now));
  const pipeline = redis.pipeline();

  pipeline.hincrby(key, "errors", 1);
  pipeline.hincrby(key, `errors:${category}`, 1);
  pipeline.expire(key, ANALYTICS_RETENTION_SECONDS);
  throwPipelineError(await pipeline.exec());
};

export const recordFormEngagement = async ({
  formId,
  event,
  now = new Date(),
}: {
  formId: string;
  event: "start" | "resume";
  now?: Date;
}) => {
  const redis = await getRedisInstance();
  const key = getAnalyticsKey(formId, getUtcDate(now));
  const pipeline = redis.pipeline();

  pipeline.hincrby(key, event === "start" ? "starts" : "resumes", 1);
  pipeline.expire(key, ANALYTICS_RETENTION_SECONDS);
  throwPipelineError(await pipeline.exec());
};

export const getSubmissionAnalytics = async ({
  formId,
  range,
  now = new Date(),
}: {
  formId: string;
  range: SubmissionAnalyticsRange;
  now?: Date;
}): Promise<SubmissionAnalytics> => {
  const redis = await getRedisInstance();
  const dates = getRangeDates(range, now);
  const fields = [
    "starts",
    "resumes",
    "submissions",
    "errors",
    "completionSeconds",
    "completedWithDuration",
    "english",
    "french",
  ];
  const pipeline = redis.pipeline();

  dates.forEach((date) => pipeline.hmget(getAnalyticsKey(formId, date), ...fields));
  const results = await pipeline.exec();
  throwPipelineError(results);

  const analyticsDays = dates.map((date, index) => {
    const values = results?.[index]?.[1];
    const parsed = Array.isArray(values)
      ? values.map((value) => toSafeInteger(value as string | null))
      : fields.map(() => 0);

    return {
      date,
      starts: parsed[0],
      resumes: parsed[1],
      submissions: parsed[2],
      errors: parsed[3],
      completionSeconds: parsed[4],
      completedWithDuration: parsed[5],
      english: parsed[6],
      french: parsed[7],
    };
  });

  const totals = analyticsDays.reduce(
    (current, day) => ({
      starts: current.starts + day.starts,
      resumes: current.resumes + day.resumes,
      submissions: current.submissions + day.submissions,
      errors: current.errors + day.errors,
      completionSeconds: current.completionSeconds + day.completionSeconds,
      completedWithDuration: current.completedWithDuration + day.completedWithDuration,
      english: current.english + day.english,
      french: current.french + day.french,
    }),
    {
      starts: 0,
      resumes: 0,
      submissions: 0,
      errors: 0,
      completionSeconds: 0,
      completedWithDuration: 0,
      english: 0,
      french: 0,
    }
  );

  return {
    starts: totals.starts,
    resumes: totals.resumes,
    submissions: totals.submissions,
    errors: totals.errors,
    averageMinutes:
      totals.completedWithDuration > 0
        ? totals.completionSeconds / totals.completedWithDuration / 60
        : null,
    english: totals.english,
    french: totals.french,
    days: analyticsDays,
  };
};
