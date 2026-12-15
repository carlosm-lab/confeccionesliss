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

  it("renders Stitch-based email template without client header chrome, keeping official palette, logo, and both receiving inboxes", () => {
    const { subject, html, text } = buildWelcomeEmail({
      fullName: "María López",
      email: "maria@example.com",
    });

    expect(subject).toContain("Confecciones Liss");
    expect(html).toContain("#143067");
    expect(html).toContain("#8B4F26");
    expect(html).toContain("#EEF0FF");
    expect(html).toContain("#FEFBFF");
    expect(html).toContain("#F7F7FC");
    expect(html).toContain("https://www.confeccionesliss.com/logo-white.png");
    expect(html).toContain(
      "https://www.confeccionesliss.com/images/email/checkroom-white.png"
    );
    expect(html).toContain(
      "https://www.confeccionesliss.com/images/email/support-agent-navy.png"
    );
    expect(html).toContain(
      "https://www.confeccionesliss.com/images/email/handshake-navy.png"
    );
    expect(html).toContain(
      "https://www.confeccionesliss.com/images/email/info-navy.png"
    );
    expect(html).toContain("https://www.confeccionesliss.com/catalogo");
    expect(html).toContain("María López");
    expect(html).not.toContain("Recibidos");
    expect(html).not.toContain("09:45 a.m.");
    expect(html).not.toContain("camila.mendez@gmail.com");

    // Dos correos oficiales de recepción + aviso de canal solo envío
    expect(html).toContain("soporte@confeccionesliss.com");
    expect(html).toContain("negocios@confeccionesliss.com");
    expect(html).toContain("notificaciones@confeccionesliss.com");
    expect(html).toContain("no recibe respuestas");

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
    expect(empty.html).toContain("¡Hola! Bienvenido/a a Confecciones Liss");
    expect(empty.text).toContain("¡Hola! Bienvenido/a a Confecciones Liss.");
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
