import { afterEach, describe, expect, it, vi } from "vitest";
import { getRedisInstance } from "@lib/integration/redisConnector";
import { checkAll, getSomeFlags } from "@lib/cache/flags";

describe("feature flags without Redis", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses test defaults for all flags without connecting to Redis", async () => {
    vi.stubEnv("REDIS_URL", "");

    await expect(checkAll()).resolves.toEqual({
      topBanner: true,
      responsesPilot: true,
      zitadelLogin: false,
    });
    expect(getRedisInstance).not.toHaveBeenCalled();
  });

  it("uses test defaults for requested flags without connecting to Redis", async () => {
    vi.stubEnv("REDIS_URL", "");

    await expect(getSomeFlags(["topBanner", "zitadelLogin"])).resolves.toEqual({
      topBanner: true,
      zitadelLogin: false,
    });
    expect(getRedisInstance).not.toHaveBeenCalled();
  });
});
