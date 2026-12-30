import Redis from "ioredis-mock";
import {
  getSubmissionAnalytics,
  recordFormEngagement,
  recordSubmissionFailure,
  recordSubmissionSuccess,
} from "./formAnalytics";

const redis = new Redis();

vi.mock("@lib/integration/redisConnector", () => ({
  getRedisInstance: vi.fn(() => redis),
}));

const now = new Date("2026-12-21T12:00:00.000Z");

describe("form submission analytics", () => {
  beforeEach(async () => {
    await redis.flushall();
  });

  it("aggregates successful submissions by day and language", async () => {
    await recordSubmissionSuccess({
      formId: "form-1",
      language: "en",
      completionSeconds: 120,
      now,
    });
    await recordSubmissionSuccess({
      formId: "form-1",
      language: "fr",
      completionSeconds: 180,
      now: new Date("2026-12-20T12:00:00.000Z"),
    });

    const analytics = await getSubmissionAnalytics({ formId: "form-1", range: 7, now });

    expect(analytics).toMatchObject({
      starts: 0,
      resumes: 0,
      submissions: 2,
      errors: 0,
      averageMinutes: 2.5,
      english: 1,
      french: 1,
    });
    expect(analytics.days).toHaveLength(7);
    expect(analytics.days.at(-1)).toMatchObject({
      date: "2026-12-21",
      submissions: 1,
      english: 1,
    });
    expect(analytics.days.at(-2)).toMatchObject({
      date: "2026-12-20",
      submissions: 1,
      french: 1,
    });
  });

  it("counts failed attempts separately from successful submissions", async () => {
    await recordSubmissionFailure({ formId: "form-1", category: "captcha", now });
    await recordSubmissionFailure({ formId: "form-1", category: "technical", now });

    const analytics = await getSubmissionAnalytics({ formId: "form-1", range: 7, now });

    expect(analytics.submissions).toBe(0);
    expect(analytics.errors).toBe(2);
    expect(analytics.averageMinutes).toBeNull();
    expect(analytics.days.at(-1)?.errors).toBe(2);
  });

  it("tracks starts and restored forms", async () => {
    await recordFormEngagement({ formId: "form-1", event: "start", now });
    await recordFormEngagement({ formId: "form-1", event: "start", now });
    await recordFormEngagement({ formId: "form-1", event: "resume", now });

    const analytics = await getSubmissionAnalytics({ formId: "form-1", range: 7, now });

    expect(analytics.starts).toBe(2);
    expect(analytics.resumes).toBe(1);
    expect(analytics.days.at(-1)).toMatchObject({ starts: 2, resumes: 1 });
  });

  it("does not include submissions outside the selected range", async () => {
    await recordSubmissionSuccess({
      formId: "form-1",
      language: "en",
      now: new Date("2026-11-01T12:00:00.000Z"),
    });

    const analytics = await getSubmissionAnalytics({ formId: "form-1", range: 30, now });

    expect(analytics.submissions).toBe(0);
  });
});
