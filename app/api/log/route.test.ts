import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  config: { allowedOrigin: "https://forms.example" as string | undefined },
  getClientIp: vi.fn(),
  getRedisInstance: vi.fn(),
  incr: vi.fn(),
  expire: vi.fn(),
  validateLogToken: vi.fn(),
  logMessage: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock("next/server", () => ({ NextRequest: Request, NextResponse: Response }));
vi.mock("@lib/origin", () => mocks.config);
vi.mock("@lib/ip", () => ({ getClientIp: mocks.getClientIp }));
vi.mock("@lib/integration/redisConnector", () => ({
  getRedisInstance: mocks.getRedisInstance,
}));
vi.mock("@lib/clientLogging/logToken", () => ({ validateLogToken: mocks.validateLogToken }));
vi.mock("@lib/logger", () => ({ logMessage: mocks.logMessage }));

import { POST } from "./route";

const makeRequest = (origin: string | null = "https://forms.example") =>
  new NextRequest("https://forms.example/api/log", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(origin === null ? {} : { origin }),
    },
    body: JSON.stringify({
      entries: [{ level: "info", message: "Client event", timestamp: Date.now() }],
    }),
  });

describe("client logging hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.config.allowedOrigin = "https://forms.example";
    mocks.getClientIp.mockResolvedValue("198.51.100.1");
    mocks.getRedisInstance.mockResolvedValue({ incr: mocks.incr, expire: mocks.expire });
    mocks.incr.mockResolvedValue(1);
    mocks.expire.mockResolvedValue(1);
    mocks.validateLogToken.mockReturnValue(true);
  });

  it.each([
    null,
    "null",
    "not-an-origin",
    "https://attacker.example",
    "https://forms.example.attacker.example",
    "http://forms.example",
    "https://forms.example:444",
  ])("rejects origin %s before reading the body or accessing Redis", async (origin) => {
    const request = makeRequest(origin);
    const parseBody = vi.spyOn(request, "json");

    expect((await POST(request)).status).toBe(403);
    expect(parseBody).not.toHaveBeenCalled();
    expect(mocks.getClientIp).not.toHaveBeenCalled();
    expect(mocks.getRedisInstance).not.toHaveBeenCalled();
    expect(mocks.logMessage.warn).not.toHaveBeenCalled();
    expect(mocks.logMessage.error).not.toHaveBeenCalled();
    expect(mocks.logMessage.info).not.toHaveBeenCalled();
  });

  it("fails closed when HOST_URL is missing", async () => {
    mocks.config.allowedOrigin = undefined;

    expect((await POST(makeRequest())).status).toBe(500);
    expect(mocks.getRedisInstance).not.toHaveBeenCalled();
    expect(mocks.logMessage.error).toHaveBeenCalledOnce();
  });

  it("accepts same-origin JSON without a token header, including beacon payloads", async () => {
    expect((await POST(makeRequest())).status).toBe(200);
    expect(mocks.logMessage.info).toHaveBeenCalledOnce();
    expect(mocks.logMessage.warn).not.toHaveBeenCalled();
  });

  it("accepts the last allowed request and warns only on the first rejection", async () => {
    mocks.incr.mockResolvedValueOnce(30).mockResolvedValueOnce(31).mockResolvedValueOnce(32);

    expect((await POST(makeRequest())).status).toBe(200);
    expect((await POST(makeRequest())).status).toBe(429);
    expect((await POST(makeRequest())).status).toBe(429);
    expect(mocks.logMessage.warn).toHaveBeenCalledExactlyOnceWith(
      "Client log rate limit exceeded: 198.51.100.1"
    );
    expect(mocks.logMessage.info).toHaveBeenCalledOnce();
  });
});
