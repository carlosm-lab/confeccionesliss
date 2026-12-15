// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRevalidatePath, mockEnv } = vi.hoisted(() => ({
  mockRevalidatePath: vi.fn(),
  mockEnv: {
    NODE_ENV: "production" as "development" | "test" | "production",
    REVALIDATE_SECRET: "test_revalidate_secret_tarea1_123456",
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    log: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

import { GET, POST } from "../route";

const VALID_SECRET = mockEnv.REVALIDATE_SECRET;

let ipCounter = 1;
function nextTestIp(): string {
  ipCounter += 1;
  return `198.51.100.${ipCounter}`;
}

function makePostRequest(options: {
  url?: string;
  headers?: Record<string, string>;
  body?: string;
  ip?: string;
}): NextRequest {
  const headers = new Headers(options.headers);
  if (!headers.has("x-real-ip") && !headers.has("x-vercel-forwarded-for")) {
    headers.set("x-real-ip", options.ip ?? nextTestIp());
  }

  return new NextRequest(
    options.url ?? "https://www.confeccionesliss.com/api/revalidate",
    {
      method: "POST",
      headers,
      body: options.body,
    }
  );
}

describe("POST / GET /api/revalidate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRevalidatePath.mockImplementation(() => {});
  });

  describe("GET handler", () => {
    it("returns 405 with Allow: POST and Cache-Control: no-store", async () => {
      const response = await GET();
      const json = await response.json();

      expect(response.status).toBe(405);
      expect(response.headers.get("Allow")).toBe("POST");
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(json).toEqual({ error: "Method not allowed" });
    });
  });

  describe("Authentication", () => {
    it("returns 401 when no auth header is provided", async () => {
      const req = makePostRequest({ body: JSON.stringify({ path: "/" }) });
      const res = await POST(req);

      expect(res.status).toBe(401);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("returns 401 when secret is passed only via query string (?secret=...) without auth header", async () => {
      const req = makePostRequest({
        url: `https://www.confeccionesliss.com/api/revalidate?secret=${VALID_SECRET}`,
        body: JSON.stringify({ path: "/" }),
      });
      const res = await POST(req);

      expect(res.status).toBe(401);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("returns 401 when secret is passed only in JSON body without auth header", async () => {
      const req = makePostRequest({
        body: JSON.stringify({ secret: VALID_SECRET, path: "/" }),
      });
      const res = await POST(req);

      expect(res.status).toBe(401);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("returns 401 for invalid x-revalidate-secret or invalid Bearer token", async () => {
      const resCustom = await POST(
        makePostRequest({
          headers: { "x-revalidate-secret": "wrong_secret_value_123456" },
          body: JSON.stringify({ path: "/" }),
        })
      );
      expect(resCustom.status).toBe(401);
      expect(resCustom.headers.get("Cache-Control")).toBe("no-store");

      const resBearer = await POST(
        makePostRequest({
          headers: { authorization: "Bearer wrong_secret_value_123456" },
          body: JSON.stringify({ path: "/" }),
        })
      );
      expect(resBearer.status).toBe(401);
      expect(resBearer.headers.get("Cache-Control")).toBe("no-store");
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("Successful revalidation", () => {
    it("returns 200 with Cache-Control: no-store and revalidates root + catalog paths using x-revalidate-secret", async () => {
      const req = makePostRequest({
        headers: { "x-revalidate-secret": VALID_SECRET },
        body: JSON.stringify({ path: "/" }),
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json.success).toBe(true);
      expect(json.message).toContain("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/catalogo");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/(public)", "page");
      expect(mockRevalidatePath).toHaveBeenCalledWith(
        "/(public)/catalogo",
        "page"
      );
      expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");
    });

    it("returns 200 using Authorization: Bearer <valid> and revalidates the requested path", async () => {
      const req = makePostRequest({
        headers: { authorization: `Bearer ${VALID_SECRET}` },
        body: JSON.stringify({ path: "/catalogo/scrubs" }),
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json.success).toBe(true);
      expect(mockRevalidatePath).toHaveBeenCalledTimes(1);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/catalogo/scrubs");
    });

    it("defaults to '/' when request body is empty", async () => {
      const req = makePostRequest({
        headers: { "x-revalidate-secret": VALID_SECRET },
      });
      const res = await POST(req);

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/catalogo");
    });
  });

  describe("Input validation", () => {
    it.each([
      ["path traversal", "../etc"],
      ["protocol-relative URL", "//evil.com"],
      ["query string in path", "/foo?a=1"],
      ["hash fragment in path", "/foo#bar"],
      ["non-string number path", 123],
      ["non-string null path", null],
      ["path exceeding 256 characters", `/${"a".repeat(256)}`],
    ])("returns 400 for invalid path (%s)", async (_label, invalidPath) => {
      const req = makePostRequest({
        headers: { "x-revalidate-secret": VALID_SECRET },
        body: JSON.stringify({ path: invalidPath }),
      });
      const res = await POST(req);

      expect(res.status).toBe(400);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("returns 400 for malformed JSON or non-object JSON body", async () => {
      const malformedRes = await POST(
        makePostRequest({
          headers: { "x-revalidate-secret": VALID_SECRET },
          body: "{invalid-json",
        })
      );
      expect(malformedRes.status).toBe(400);
      expect(malformedRes.headers.get("Cache-Control")).toBe("no-store");

      const arrayRes = await POST(
        makePostRequest({
          headers: { "x-revalidate-secret": VALID_SECRET },
          body: JSON.stringify(["/"]),
        })
      );
      expect(arrayRes.status).toBe(400);
      expect(arrayRes.headers.get("Cache-Control")).toBe("no-store");
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("IP rate limiting", () => {
    it("returns 429 with Retry-After after >10 requests from the same IP, while another IP is not blocked", async () => {
      const blockedIp = "203.0.113.77";
      const otherIp = "203.0.113.88";

      for (let i = 0; i < 10; i++) {
        const okRes = await POST(
          makePostRequest({
            ip: blockedIp,
            headers: { "x-revalidate-secret": VALID_SECRET },
            body: JSON.stringify({ path: "/catalogo" }),
          })
        );
        expect(okRes.status).toBe(200);
      }

      const limitedRes = await POST(
        makePostRequest({
          ip: blockedIp,
          headers: { "x-revalidate-secret": VALID_SECRET },
          body: JSON.stringify({ path: "/catalogo" }),
        })
      );
      expect(limitedRes.status).toBe(429);
      expect(limitedRes.headers.get("Cache-Control")).toBe("no-store");
      const retryAfter = Number(limitedRes.headers.get("Retry-After"));
      expect(Number.isFinite(retryAfter)).toBe(true);
      expect(retryAfter).toBeGreaterThanOrEqual(1);

      const otherIpRes = await POST(
        makePostRequest({
          ip: otherIp,
          headers: { "x-revalidate-secret": VALID_SECRET },
          body: JSON.stringify({ path: "/catalogo" }),
        })
      );
      expect(otherIpRes.status).toBe(200);
    });
  });

  describe("Error handling", () => {
    it("returns 500 with generic 'Internal server error' when revalidatePath throws without leaking internal details", async () => {
      const sensitiveDetail = "ECONNREFUSED redis://internal-cache:6379 secret";
      mockRevalidatePath.mockImplementationOnce(() => {
        throw new Error(sensitiveDetail);
      });

      const req = makePostRequest({
        headers: { "x-revalidate-secret": VALID_SECRET },
        body: JSON.stringify({ path: "/catalogo/scrubs" }),
      });
      const res = await POST(req);
      const rawText = await res.text();
      const json = JSON.parse(rawText);

      expect(res.status).toBe(500);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json).toEqual({ success: false, error: "Internal server error" });
      expect(rawText).not.toContain(sensitiveDetail);
      expect(rawText).not.toContain("redis://");
    });
  });
});
