// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const { mockEnv } = vi.hoisted(() => ({
  mockEnv: {
    RESEND_API_KEY: "re_test_key_123456" as string | undefined,
  },
}));

vi.mock("server-only", () => ({}));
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

import { buildWelcomeEmail } from "../welcomeEmail";
import { sendWelcomeEmail } from "../../welcomeEmailService";

describe("Welcome Email template & Resend service", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockEnv.RESEND_API_KEY = "re_test_key_123456";
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("renders flat mobile-first executive design with official palette, PNG logo, both receiving inboxes, and no nested cards", () => {
    const { subject, html, text } = buildWelcomeEmail({
      fullName: "María López",
      email: "maria@example.com",
    });

    expect(subject).toContain("Confecciones Liss");
    expect(html).toContain("#143067");
    expect(html).toContain("#f8f9fb");
    expect(html).toContain("#ffffff");
    expect(html).toContain("#444650");
    expect(html).toContain("@media only screen and (max-width: 600px)");
    expect(html).toContain("font-size:16px");
    expect(html).not.toContain("border-radius:12px");
    expect(html).not.toContain("border-radius:8px");
    expect(html).toContain("https://www.confeccionesliss.com/logo-white.png");
    expect(html).toContain("https://www.confeccionesliss.com/catalogo");
    expect(html).toContain("María López");

    // Dos correos oficiales de recepción + aviso de canal solo envío
    expect(html).toContain("soporte@confeccionesliss.com");
    expect(html).toContain("negocios@confeccionesliss.com");
    expect(html).toContain("notificaciones@confeccionesliss.com");
    expect(html).toContain("no admite respuestas");

    expect(text).toContain("María López");
    expect(text).toContain("soporte@confeccionesliss.com");
    expect(text).toContain("negocios@confeccionesliss.com");
    expect(text).toContain("notificaciones@confeccionesliss.com");
  });

  it("escapes HTML in fullName and falls back to generic greeting when empty", () => {
    const xss = buildWelcomeEmail({
      fullName: '<script>alert("xss")</script>',
      email: "test@example.com",
    });
    expect(xss.html).not.toContain("<script>");
    expect(xss.html).toContain(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );

    const empty = buildWelcomeEmail({ fullName: " ", email: "a@b.com" });
    expect(empty.html).toContain("Estimado/a cliente,");
    expect(empty.text).toContain("Estimado/a cliente,");
  });

  it("sends Resend REST payload with official notifications sender and soporte reply_to", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ id: "email_123" }), { status: 200 })
      );
    global.fetch = mockFetch as unknown as typeof fetch;

    const result = await sendWelcomeEmail({
      to: "cliente@example.com",
      fullName: "Carlos Méndez",
    });

    expect(result).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer re_test_key_123456"
    );
    const body = JSON.parse(init.body as string);
    expect(body.from).toBe(
      "Confecciones Liss <notificaciones@confeccionesliss.com>"
    );
    expect(body.to).toEqual(["cliente@example.com"]);
    expect(body.reply_to).toBe("soporte@confeccionesliss.com");
    expect(body.html).toContain("Carlos Méndez");
    expect(body.html).toContain("soporte@confeccionesliss.com");
    expect(body.html).toContain("negocios@confeccionesliss.com");
  });

  it("skips cleanly without RESEND_API_KEY and returns non-throwing error on Resend 500", async () => {
    mockEnv.RESEND_API_KEY = undefined;
    const skipped = await sendWelcomeEmail({ to: "a@b.com" });
    expect(skipped).toEqual({
      ok: false,
      skipped: true,
      error: "missing_api_key",
    });

    mockEnv.RESEND_API_KEY = "re_test_key_123456";
    global.fetch = vi
      .fn()
      .mockResolvedValue(
        new Response("err", { status: 500 })
      ) as unknown as typeof fetch;

    const failed = await sendWelcomeEmail({ to: "a@b.com" });
    expect(failed).toEqual({ ok: false, error: "resend_500" });
  });
});
