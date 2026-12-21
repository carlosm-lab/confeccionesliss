// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockInsert } = vi.hoisted(() => ({
  mockInsert: vi.fn().mockResolvedValue({ error: null }),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      insert: mockInsert,
    }),
  }),
}));

import { POST } from "../route";

describe("POST /api/csp-report", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon_key";
  });

  it("ignores eval/wasm-eval reports originating from browser extensions with 202", async () => {
    const req = new NextRequest(
      "https://www.confeccionesliss.com/api/csp-report",
      {
        method: "POST",
        headers: {
          "content-type": "application/csp-report",
          "x-vercel-forwarded-for": "190.87.1.1",
        },
        body: JSON.stringify({
          "csp-report": {
            "blocked-uri": "eval",
            "violated-directive": "script-src",
            "source-file": "chrome-extension://abcdef123456/content.js",
            "document-uri": "https://www.confeccionesliss.com/contacto",
          },
        }),
      }
    );

    const res = await POST(req);
    expect(res.status).toBe(202);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("persists legitimate CSP violations with 204", async () => {
    const req = new NextRequest(
      "https://www.confeccionesliss.com/api/csp-report",
      {
        method: "POST",
        headers: {
          "content-type": "application/csp-report",
          "x-vercel-forwarded-for": "190.87.1.2",
          "user-agent": "TestBrowser/1.0",
        },
        body: JSON.stringify({
          "csp-report": {
            "blocked-uri": "https://evil.example.com/script.js",
            "violated-directive": "script-src-elem",
            "source-file": "https://www.confeccionesliss.com/contacto",
            "line-number": 42,
            "document-uri": "https://www.confeccionesliss.com/contacto",
          },
        }),
      }
    );

    const res = await POST(req);
    expect(res.status).toBe(204);
    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        event_type: "csp_violation",
        ip: "190.87.1.2",
        payload: expect.objectContaining({
          blocked_uri: "https://evil.example.com/script.js",
          violated_directive: "script-src-elem",
        }),
      })
    );
  });
});
