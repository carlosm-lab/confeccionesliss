// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockExchangeCodeForSession, mockRpc, mockSendWelcomeEmail } =
  vi.hoisted(() => ({
    mockExchangeCodeForSession: vi.fn(),
    mockRpc: vi.fn(),
    mockSendWelcomeEmail: vi.fn(),
  }));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      exchangeCodeForSession: mockExchangeCodeForSession,
    },
    rpc: mockRpc,
  }),
}));

vi.mock("@/lib/welcomeEmailService", () => ({
  sendWelcomeEmail: mockSendWelcomeEmail,
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    log: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

import { GET } from "../route";

describe("GET /auth/callback welcome email integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.confeccionesliss.com";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon_key";
  });

  it("sends welcome email once when claim_welcome_email returns true and redirects cleanly", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: {
        user: {
          id: "user-1",
          email: "nuevo@example.com",
          app_metadata: {},
          user_metadata: { full_name: "Ana García" },
        },
      },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: true, error: null });
    mockSendWelcomeEmail.mockResolvedValue({ ok: true });

    const res = await GET(
      new NextRequest(
        "https://www.confeccionesliss.com/auth/callback?code=oauth_code"
      )
    );

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://www.confeccionesliss.com/"
    );
    expect(mockRpc).toHaveBeenCalledWith("claim_welcome_email");
    expect(mockSendWelcomeEmail).toHaveBeenCalledWith({
      to: "nuevo@example.com",
      fullName: "Ana García",
    });
    expect(mockRpc).not.toHaveBeenCalledWith("release_welcome_email");
  });

  it("does not send welcome email for returning users (claim_welcome_email = false)", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: {
        user: {
          id: "user-2",
          email: "existente@example.com",
          app_metadata: {},
          user_metadata: { full_name: "Luis" },
        },
      },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: false, error: null });

    const res = await GET(
      new NextRequest(
        "https://www.confeccionesliss.com/auth/callback?code=oauth_code"
      )
    );

    expect(res.status).toBe(307);
    expect(mockSendWelcomeEmail).not.toHaveBeenCalled();
  });

  it("releases claim on transient send failure without blocking login redirect", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: {
        user: {
          id: "user-3",
          email: "fallo@example.com",
          app_metadata: {},
          user_metadata: { name: "Sofía" },
        },
      },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: true, error: null });
    mockSendWelcomeEmail.mockResolvedValue({
      ok: false,
      error: "resend_500",
    });

    const res = await GET(
      new NextRequest(
        "https://www.confeccionesliss.com/auth/callback?code=oauth_code"
      )
    );

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://www.confeccionesliss.com/"
    );
    expect(mockRpc).toHaveBeenCalledWith("claim_welcome_email");
    expect(mockRpc).toHaveBeenCalledWith("release_welcome_email");
  });
});
