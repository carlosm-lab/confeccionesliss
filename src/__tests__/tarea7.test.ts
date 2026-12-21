import React from "react";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { NextRequest } from "next/server";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const {
  mockEnv,
  mockClientEnv,
  mockRequestHeaders,
  mockMessagesInsert,
  mockSecurityEventsInsert,
  mockRpc,
  mockServerGetUser,
  mockClientGetUser,
  mockClientGetSession,
  mockClientOnAuthStateChange,
  mockClientSignOut,
  mockProfileSingle,
  mockCartState,
} = vi.hoisted(() => ({
  mockEnv: {
    NODE_ENV: "test" as "development" | "test" | "production",
    VAPID_PRIVATE_KEY: "placeholder_vapid_private",
    VAPID_SUBJECT: "mailto:soporte@confeccionesliss.com",
    REVALIDATE_SECRET: "local_prod_build_secret_min_16_chars",
    TURNSTILE_SECRET_KEY: undefined as string | undefined,
    UPSTASH_REDIS_REST_URL: undefined as string | undefined,
    UPSTASH_REDIS_REST_TOKEN: undefined as string | undefined,
    NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder_key",
    NEXT_PUBLIC_WHATSAPP_NUMBER: "50373317181",
    NEXT_PUBLIC_CONTACT_EMAIL: "contacto@confeccionesliss.com",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: undefined as string | undefined,
    NEXT_PUBLIC_SITE_URL: "https://www.confeccionesliss.com",
    NEXT_PUBLIC_HOME_ONLY: "false" as "true" | "false",
    NEXT_PUBLIC_ENABLE_BLOG: "false" as "true" | "false",
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: "placeholder_client_id",
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: "placeholder_vapid",
    NEXT_PUBLIC_GOOGLE_MERCHANT_ID: "5773588467",
  },
  mockClientEnv: {
    NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder_key",
    NEXT_PUBLIC_WHATSAPP_NUMBER: "50373317181",
    NEXT_PUBLIC_CONTACT_EMAIL: "contacto@confeccionesliss.com",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: undefined as string | undefined,
    NEXT_PUBLIC_SITE_URL: "https://www.confeccionesliss.com",
    NEXT_PUBLIC_HOME_ONLY: "false",
    NEXT_PUBLIC_ENABLE_BLOG: "false",
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: "placeholder_client_id",
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: "placeholder_vapid",
  },
  mockRequestHeaders: new Map<string, string>(),
  mockMessagesInsert: vi.fn(),
  mockSecurityEventsInsert: vi.fn(),
  mockRpc: vi.fn(),
  mockServerGetUser: vi.fn(),
  mockClientGetUser: vi.fn(),
  mockClientGetSession: vi.fn(),
  mockClientOnAuthStateChange: vi.fn(),
  mockClientSignOut: vi.fn(),
  mockProfileSingle: vi.fn(),
  mockCartState: {
    cartItems: [],
    cartTotal: 0,
    setIsCartOpen: vi.fn(),
  },
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("@/lib/clientEnv", () => ({
  clientEnv: mockClientEnv,
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(
    async () => new Headers(Array.from(mockRequestHeaders.entries()))
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    prefetch?: boolean;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
    React.createElement("a", { href, ...rest }, children),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    priority: _priority,
    unoptimized: _unoptimized,
    fill: _fill,
    blurDataURL: _blurDataURL,
    placeholder: _placeholder,
    ...rest
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    priority?: boolean;
    unoptimized?: boolean;
    fill?: boolean;
    blurDataURL?: string;
    placeholder?: string;
  }) =>
    React.createElement("img", {
      src: typeof src === "string" ? src : "",
      alt,
      ...rest,
    }),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: mockRpc,
    from: (table: string) => {
      if (table === "messages") {
        return { insert: mockMessagesInsert };
      }
      if (table === "security_events") {
        return { insert: mockSecurityEventsInsert };
      }
      return {
        insert: vi.fn().mockResolvedValue({ data: null, error: null }),
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
      };
    },
  }),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: mockServerGetUser,
    },
  }),
  createBrowserClient: vi.fn(),
}));

vi.mock("@/lib/supabaseClient", () => ({
  getSupabaseClient: () => ({
    auth: {
      getUser: mockClientGetUser,
      getSession: mockClientGetSession,
      onAuthStateChange: mockClientOnAuthStateChange,
      signOut: mockClientSignOut,
    },
    from: (table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              single: mockProfileSingle,
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
      };
    },
  }),
}));

vi.mock("@/context/CartContext", () => ({
  useCart: () => mockCartState,
}));

vi.mock("@/components/contacto/LazyMap", () => ({
  LazyMap: ({ title }: { title: string; src: string }) =>
    React.createElement("div", { "data-testid": "lazy-map", title }),
}));

import {
  contactSchema,
  contactSubmissionSchema,
} from "@/schemas/contactSchema";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { checkIpRateLimit } from "@/lib/rateLimit";
import { sendContactMessage } from "@/actions/contact";
import ContactoPage from "@/app/(public)/contacto/page";
import { ContactForm } from "@/components/contacto/ContactForm";
import { proxy } from "@/proxy";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import CuentaPageClient from "@/app/(public)/cuenta/CuentaPageClient";
import {
  buildCartWhatsAppMessage,
  buildQuoteUrl,
  buildWhatsAppUrl,
  sanitizeWhatsAppText,
  sanitizeWhatsAppUrlField,
} from "@/lib/whatsapp";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

function loadIsAllowedPushEndpoint(): (rawUrl: string) => boolean {
  const filePath = path.resolve(
    process.cwd(),
    "supabase/functions/send-push/index.ts"
  );
  const source = fs.readFileSync(filePath, "utf8");
  const start = source.indexOf("const ALLOWED_PUSH_EXACT_HOSTS");
  const end = source.indexOf("// ── Web Push (VAPID)");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error(
      "Could not locate isAllowedPushEndpoint in send-push/index.ts"
    );
  }
  const snippet = source.slice(start, end);
  const transpiled = ts.transpileModule(snippet, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;

  const exportsObj: Record<string, unknown> = {};
  const fn = new Function("exports", transpiled);
  fn(exportsObj);
  return exportsObj.isAllowedPushEndpoint as (rawUrl: string) => boolean;
}

describe("Tarea 7 — Seguridad Aplicativa, Cabeceras OWASP/CSP, Auth/RLS y Cierre", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.NODE_ENV = "test";
    mockEnv.TURNSTILE_SECRET_KEY = undefined;
    mockEnv.UPSTASH_REDIS_REST_URL = undefined;
    mockEnv.UPSTASH_REDIS_REST_TOKEN = undefined;
    mockEnv.NEXT_PUBLIC_HOME_ONLY = "false";
    mockEnv.NEXT_PUBLIC_ENABLE_BLOG = "false";
    mockClientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY = undefined;
    mockClientEnv.NEXT_PUBLIC_WHATSAPP_NUMBER = "50373317181";
    mockRequestHeaders.clear();

    mockMessagesInsert.mockResolvedValue({ data: null, error: null });
    mockSecurityEventsInsert.mockResolvedValue({ data: null, error: null });
    mockRpc.mockResolvedValue({ data: false, error: null });
    mockServerGetUser.mockResolvedValue({ data: { user: null }, error: null });
    mockClientGetUser.mockResolvedValue({ data: { user: null }, error: null });
    mockClientGetSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    mockClientOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
    mockClientSignOut.mockResolvedValue({ error: null });
    mockProfileSingle.mockResolvedValue({ data: null, error: null });

    const ss = createMemoryStorage();
    vi.stubGlobal("sessionStorage", ss);
    Object.defineProperty(window, "sessionStorage", {
      value: ss,
      configurable: true,
    });
    delete (window as { turnstile?: unknown }).turnstile;
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document
      .querySelectorAll('script[src*="challenges.cloudflare.com/turnstile"]')
      .forEach((el) => el.remove());
  });

  describe("1. contactSchema & contactSubmissionSchema (src/schemas/contactSchema.ts)", () => {
    it("trims fields, lowercases email, and accepts valid submission with optional empty telefono", () => {
      const parsed = contactSubmissionSchema.safeParse({
        nombre: "  María García  ",
        email: "  Maria.Garcia@Ejemplo.COM ",
        telefono: "  ",
        asunto: "  Consulta sobre uniformes  ",
        mensaje: "  Hola,\n\tquisiera cotizar 20 uniformes escolares.  ",
        turnstileToken: "  token-123  ",
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data).toEqual({
          nombre: "María García",
          email: "maria.garcia@ejemplo.com",
          telefono: "",
          asunto: "Consulta sobre uniformes",
          mensaje: "Hola,\n\tquisiera cotizar 20 uniformes escolares.",
          turnstileToken: "token-123",
        });
      }
    });

    it("rejects invalid emails, malformed phones, null/control bytes, and oversized fields", () => {
      const cases = [
        {
          label: "invalid email",
          input: {
            nombre: "Ana López",
            email: "not-an-email",
            telefono: "7000-0000",
            asunto: "Consulta general",
            mensaje: "Mensaje suficientemente largo",
          },
        },
        {
          label: "invalid phone characters",
          input: {
            nombre: "Ana López",
            email: "ana@ejemplo.com",
            telefono: "abc12345!",
            asunto: "Consulta general",
            mensaje: "Mensaje suficientemente largo",
          },
        },
        {
          label: "null byte in nombre",
          input: {
            nombre: "Ana\x00López",
            email: "ana@ejemplo.com",
            telefono: "",
            asunto: "Consulta general",
            mensaje: "Mensaje suficientemente largo",
          },
        },
        {
          label: "control char / newline in asunto",
          input: {
            nombre: "Ana López",
            email: "ana@ejemplo.com",
            telefono: "",
            asunto: "Consulta\nInyectada",
            mensaje: "Mensaje suficientemente largo",
          },
        },
        {
          label: "null byte in mensaje",
          input: {
            nombre: "Ana López",
            email: "ana@ejemplo.com",
            telefono: "",
            asunto: "Consulta general",
            mensaje: "Mensaje con byte nulo \x00 oculto",
          },
        },
        {
          label: "oversized nombre (>100)",
          input: {
            nombre: "A".repeat(101),
            email: "ana@ejemplo.com",
            telefono: "",
            asunto: "Consulta general",
            mensaje: "Mensaje suficientemente largo",
          },
        },
        {
          label: "oversized email (>254)",
          input: {
            nombre: "Ana López",
            email: `${"a".repeat(245)}@ejemplo.com`,
            telefono: "",
            asunto: "Consulta general",
            mensaje: "Mensaje suficientemente largo",
          },
        },
        {
          label: "oversized asunto (>200)",
          input: {
            nombre: "Ana López",
            email: "ana@ejemplo.com",
            telefono: "",
            asunto: "A".repeat(201),
            mensaje: "Mensaje suficientemente largo",
          },
        },
        {
          label: "oversized mensaje (>2000)",
          input: {
            nombre: "Ana López",
            email: "ana@ejemplo.com",
            telefono: "",
            asunto: "Consulta general",
            mensaje: "M".repeat(2001),
          },
        },
      ];

      for (const testCase of cases) {
        const res = contactSchema.safeParse(testCase.input);
        expect(res.success, testCase.label).toBe(false);
      }

      const oversizedToken = contactSubmissionSchema.safeParse({
        nombre: "Ana López",
        email: "ana@ejemplo.com",
        telefono: "",
        asunto: "Consulta general",
        mensaje: "Mensaje suficientemente largo",
        turnstileToken: "t".repeat(4097),
      });
      expect(oversizedToken.success).toBe(false);
    });
  });

  describe("2. verifyTurnstileToken (src/lib/turnstile.ts)", () => {
    it("fails closed in production when secret or token is missing, or siteverify fails/errors", async () => {
      mockEnv.NODE_ENV = "production";
      mockEnv.TURNSTILE_SECRET_KEY = undefined;
      expect(await verifyTurnstileToken({ token: "tok" })).toEqual({
        ok: false,
        reason: "missing_secret_key",
      });

      mockEnv.TURNSTILE_SECRET_KEY = "prod-secret";
      expect(await verifyTurnstileToken({ token: "  " })).toEqual({
        ok: false,
        reason: "missing_token",
      });

      const fetchMock = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: false,
          "error-codes": ["invalid-input-response"],
        }),
      });
      vi.stubGlobal("fetch", fetchMock);

      expect(
        await verifyTurnstileToken({ token: "bad-tok", remoteIp: "1.2.3.4" })
      ).toEqual({
        ok: false,
        reason: "verification_failed",
        errorCodes: ["invalid-input-response"],
      });

      fetchMock.mockRejectedValueOnce(new Error("network down"));
      expect(await verifyTurnstileToken({ token: "tok" })).toEqual({
        ok: false,
        reason: "verification_failed",
      });
    });

    it("allows safe dev bypass only when NODE_ENV !== production and secret is unset, and succeeds on siteverify=true", async () => {
      mockEnv.NODE_ENV = "development";
      mockEnv.TURNSTILE_SECRET_KEY = undefined;
      expect(await verifyTurnstileToken({ token: undefined })).toEqual({
        ok: true,
        reason: "dev_bypass_no_secret",
      });

      mockEnv.TURNSTILE_SECRET_KEY = "dev-secret";
      expect(await verifyTurnstileToken({ token: "" })).toEqual({
        ok: false,
        reason: "missing_token",
      });

      mockEnv.NODE_ENV = "production";
      mockEnv.TURNSTILE_SECRET_KEY = "prod-secret";
      const fetchMock = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });
      vi.stubGlobal("fetch", fetchMock);

      const res = await verifyTurnstileToken({
        token: "valid-token",
        remoteIp: "198.51.100.2",
      });
      expect(res).toEqual({ ok: true, reason: "verified" });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify"
      );
      expect((init as RequestInit).method).toBe("POST");
      const bodyStr = (init as RequestInit).body?.toString() ?? "";
      expect(bodyStr).toContain("secret=prod-secret");
      expect(bodyStr).toContain("response=valid-token");
      expect(bodyStr).toContain("remoteip=198.51.100.2");
    });
  });

  describe("3. checkIpRateLimit (src/lib/rateLimit.ts)", () => {
    it("enforces IP-only rate limit in memory fallback when Upstash is unconfigured", async () => {
      const ip = "198.51.100.20";
      const r1 = await checkIpRateLimit({
        keyPrefix: "t7:mem",
        ip,
        limit: 2,
        windowSeconds: 60,
      });
      const r2 = await checkIpRateLimit({
        keyPrefix: "t7:mem",
        ip,
        limit: 2,
        windowSeconds: 60,
      });
      const r3 = await checkIpRateLimit({
        keyPrefix: "t7:mem",
        ip,
        limit: 2,
        windowSeconds: 60,
      });
      const otherIp = await checkIpRateLimit({
        keyPrefix: "t7:mem",
        ip: "198.51.100.21",
        limit: 2,
        windowSeconds: 60,
      });

      expect(r1).toMatchObject({
        allowed: true,
        remaining: 1,
        backend: "memory",
      });
      expect(r2).toMatchObject({
        allowed: true,
        remaining: 0,
        backend: "memory",
      });
      expect(r3).toMatchObject({
        allowed: false,
        remaining: 0,
        backend: "memory",
      });
      expect(otherIp).toMatchObject({
        allowed: true,
        remaining: 1,
        backend: "memory",
      });
    });

    it("uses Upstash Redis REST pipeline when configured and falls back to memory if Upstash fails", async () => {
      mockEnv.UPSTASH_REDIS_REST_URL = "https://redis.upstash.example";
      mockEnv.UPSTASH_REDIS_REST_TOKEN = "upstash-token";

      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ result: 1 }, { result: -1 }],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ result: 1 }),
        });
      vi.stubGlobal("fetch", fetchMock);

      const upstashRes = await checkIpRateLimit({
        keyPrefix: "t7:upstash",
        ip: "203.0.113.5",
        limit: 5,
        windowSeconds: 600,
      });

      expect(upstashRes).toEqual({
        allowed: true,
        remaining: 4,
        retryAfterSeconds: 600,
        backend: "upstash",
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0][0]).toBe(
        "https://redis.upstash.example/pipeline"
      );
      expect(fetchMock.mock.calls[1][0]).toContain(
        "/expire/t7%3Aupstash%3A203.0.113.5/600"
      );

      // Upstash failure triggers automatic memory fallback
      fetchMock.mockRejectedValueOnce(new Error("redis timeout"));
      const fallbackRes = await checkIpRateLimit({
        keyPrefix: "t7:upstash-fallback",
        ip: "203.0.113.6",
        limit: 2,
        windowSeconds: 60,
      });
      expect(fallbackRes).toMatchObject({
        allowed: true,
        remaining: 1,
        backend: "memory",
      });
    });
  });

  describe("4. sendContactMessage (src/actions/contact.ts)", () => {
    const basePayload = {
      nombre: "Carlos Ramírez",
      email: "carlos@ejemplo.com",
      telefono: "7331-7181",
      asunto: "Cotización de uniformes médicos",
      mensaje: "Necesito cotizar 15 juegos de uniformes talla M.",
      turnstileToken: "cf-token-ok",
    };

    it("rejects invalid Zod payload without calling Turnstile or inserting into messages", async () => {
      mockEnv.NODE_ENV = "production";
      mockEnv.TURNSTILE_SECRET_KEY = "prod-secret";
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      const res = await sendContactMessage({
        ...basePayload,
        email: "invalido",
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.fieldErrors?.email).toBeTruthy();
      }
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mockMessagesInsert).not.toHaveBeenCalled();
    });

    it("validates Zod -> IP rate limit -> Turnstile -> inserts into messages, and blocks on Turnstile fail or IP limit even across emails", async () => {
      mockEnv.NODE_ENV = "production";
      mockEnv.TURNSTILE_SECRET_KEY = "prod-secret";
      mockRequestHeaders.set("x-vercel-forwarded-for", "198.51.100.77");

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      vi.stubGlobal("fetch", fetchMock);

      // Turnstile failure must NOT insert into messages
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: false,
          "error-codes": ["timeout-or-duplicate"],
        }),
      });
      const turnstileFail = await sendContactMessage(basePayload);
      expect(turnstileFail.success).toBe(false);
      expect(mockMessagesInsert).not.toHaveBeenCalled();

      // Valid requests 2..5 succeed (changing email does not reset IP limit)
      for (let i = 2; i <= 5; i++) {
        const okRes = await sendContactMessage({
          ...basePayload,
          email: `cliente${i}@ejemplo.com`,
        });
        expect(okRes).toEqual({ success: true });
      }
      expect(mockMessagesInsert).toHaveBeenCalledTimes(4);

      // 6th request from same IP with a brand-new email is blocked by IP rate limit before Turnstile/messages
      fetchMock.mockClear();
      mockMessagesInsert.mockClear();
      const rateLimited = await sendContactMessage({
        ...basePayload,
        email: "otro-correo-bypass@ejemplo.com",
      });
      expect(rateLimited.success).toBe(false);
      if (!rateLimited.success) {
        expect(rateLimited.error).toMatch(/espera 10 minutos/i);
      }
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mockMessagesInsert).not.toHaveBeenCalled();
    });

    it("ignores spoofed rotating x-forwarded-for headers when x-vercel-forwarded-for and x-real-ip are absent, sharing the unknown-client bucket", async () => {
      mockEnv.NODE_ENV = "production";
      mockEnv.TURNSTILE_SECRET_KEY = "prod-secret";

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      vi.stubGlobal("fetch", fetchMock);

      for (let i = 1; i <= 5; i++) {
        mockRequestHeaders.set("x-forwarded-for", `203.0.113.${i}`);
        const res = await sendContactMessage({
          ...basePayload,
          email: `xff${i}@ejemplo.com`,
        });
        expect(res).toEqual({ success: true });
      }
      expect(mockMessagesInsert).toHaveBeenCalledTimes(5);
      expect(mockSecurityEventsInsert).toHaveBeenLastCalledWith(
        expect.objectContaining({
          event_type: "contact_message_sent",
          payload: expect.objectContaining({ ip: "unknown-client" }),
        })
      );

      // 6th request with another rotated x-forwarded-for header must be blocked on unknown-client
      fetchMock.mockClear();
      mockMessagesInsert.mockClear();
      mockRequestHeaders.set("x-forwarded-for", "203.0.113.99");
      const blocked = await sendContactMessage({
        ...basePayload,
        email: "xff6@ejemplo.com",
      });
      expect(blocked.success).toBe(false);
      if (!blocked.success) {
        expect(blocked.error).toMatch(/espera 10 minutos/i);
      }
      expect(fetchMock).not.toHaveBeenCalled();
      expect(mockMessagesInsert).not.toHaveBeenCalled();
      expect(mockSecurityEventsInsert).toHaveBeenLastCalledWith(
        expect.objectContaining({
          event_type: "contact_rate_limit_exceeded",
          payload: expect.objectContaining({ ip: "unknown-client" }),
        })
      );
    });
  });

  describe("5. ContactoPage & ContactForm Turnstile lifecycle", () => {
    it("renders ContactoPage with zero nested <main> tags", () => {
      const { container } = render(React.createElement(ContactoPage));
      expect(container.querySelectorAll("main")).toHaveLength(0);
    });

    it("keeps ContactForm Turnstile usable across consecutive submissions", async () => {
      mockClientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "test-site-key";
      mockEnv.NODE_ENV = "production";
      mockEnv.TURNSTILE_SECRET_KEY = "prod-secret";
      mockRequestHeaders.set("x-vercel-forwarded-for", "198.51.100.99");

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      vi.stubGlobal("fetch", fetchMock);

      let executeCount = 0;
      let capturedCallback: ((token: string) => void) | undefined;
      const resetMock = vi.fn();
      const removeMock = vi.fn();

      window.turnstile = {
        render: vi.fn((_container, options) => {
          capturedCallback = options.callback;
          return "widget-1";
        }),
        execute: vi.fn(() => {
          executeCount += 1;
          capturedCallback?.(`fresh-token-${executeCount}`);
        }),
        reset: resetMock,
        remove: removeMock,
      };

      render(React.createElement(ContactForm));

      const fillAndSubmit = () => {
        fireEvent.change(screen.getByLabelText(/Nombre completo/i), {
          target: { value: "Lucía Méndez" },
        });
        fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
          target: { value: "lucia@ejemplo.com" },
        });
        fireEvent.change(screen.getByLabelText(/Asunto/i), {
          target: { value: "Pedido de uniformes" },
        });
        fireEvent.change(screen.getByLabelText(/Mensaje/i), {
          target: { value: "Quisiera información sobre tallas y precios." },
        });
        fireEvent.click(
          screen.getByRole("button", { name: /Enviar mensaje/i })
        );
      };

      fillAndSubmit();
      await waitFor(() => {
        expect(screen.getByText("¡Mensaje enviado!")).toBeInTheDocument();
      });
      expect(resetMock).toHaveBeenCalledWith("widget-1");

      fireEvent.click(
        screen.getByRole("button", { name: /Enviar otro mensaje/i })
      );
      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /Enviar mensaje/i })
        ).toBeInTheDocument();
      });

      fillAndSubmit();
      await waitFor(() => {
        expect(screen.getByText("¡Mensaje enviado!")).toBeInTheDocument();
      });
      expect(executeCount).toBe(2);
      expect(mockMessagesInsert).toHaveBeenCalledTimes(2);
    });
  });

  describe("6. next.config.mjs OWASP/CSP headers & R1 images block", () => {
    it("enforces zero unsafe-eval in dev & prod, HSTS preload, DENY/nosniff/Referrer-Policy, strict connect-src/script-src, and intact images config", async () => {
      const nextConfigModule = await import("../../next.config.mjs");
      const nextConfig = nextConfigModule.default;

      for (const nodeEnv of ["development", "production"] as const) {
        vi.stubEnv("NODE_ENV", nodeEnv);
        const headerRules = await nextConfig.headers();
        const publicRule = headerRules.find((r: { source: string }) =>
          r.source.includes("(?!admin|cuenta|api|auth")
        );
        expect(publicRule).toBeDefined();
        if (!publicRule) {
          throw new Error("Expected public header rule in next.config.mjs");
        }

        const headerMap = new Map<string, string>(
          publicRule.headers.map((h: { key: string; value: string }) => [
            h.key,
            h.value,
          ])
        );

        expect(headerMap.get("X-Frame-Options")).toBe("DENY");
        expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
        expect(headerMap.get("Referrer-Policy")).toBe(
          "strict-origin-when-cross-origin"
        );

        const csp = headerMap.get("Content-Security-Policy") ?? "";
        expect(csp).not.toContain("'unsafe-eval'");
        expect(csp).toContain("frame-ancestors 'none'");

        const scriptSrc = csp.match(/script-src\s+([^;]+)/)?.[1] ?? "";
        expect(scriptSrc).toContain("https://apis.google.com");
        expect(scriptSrc).toContain("https://challenges.cloudflare.com");

        const connectSrc = csp.match(/connect-src\s+([^;]+)/)?.[1] ?? "";
        expect(connectSrc).toContain("wss://cvbdqsxjfrbwovzpydng.supabase.co");
        expect(connectSrc).toContain("https://www.google.com");
        expect(connectSrc).toContain("https://www.google.com.sv");
        expect(connectSrc).toContain("https://www.confeccionesliss.com");

        const imgSrc = csp.match(/img-src\s+([^;]+)/)?.[1] ?? "";
        expect(imgSrc).toContain("https://www.google.com");
        expect(imgSrc).toContain("https://www.google.com.sv");
        expect(imgSrc).toContain("https://www.confeccionesliss.com");

        if (nodeEnv === "production") {
          expect(headerMap.get("Strict-Transport-Security")).toBe(
            "max-age=31536000; includeSubDomains; preload"
          );
          const connectTokens = connectSrc.split(/\s+/);
          expect(connectTokens).not.toContain("ws:");
          expect(connectTokens).not.toContain("wss:");
        }
      }

      expect(nextConfig.images).toEqual({
        formats: ["image/webp"],
        qualities: [75],
        minimumCacheTTL: 31536000,
        deviceSizes: [480, 750, 1080, 1920],
        imageSizes: [48, 96, 256, 384],
        remotePatterns: [
          {
            protocol: "https",
            hostname: "lh3.googleusercontent.com",
          },
          {
            protocol: "https",
            hostname: "cvbdqsxjfrbwovzpydng.supabase.co",
            pathname: "/storage/v1/object/public/**",
          },
        ],
      });
    });
  });

  describe("7. src/proxy.ts killswitch & /admin getUser() protection", () => {
    it("allows /admin, /admin/login, /admin/settings, and /auth/callback during active production killswitch while still protecting /admin/settings via getUser()", async () => {
      mockEnv.NODE_ENV = "production";
      mockRpc.mockResolvedValue({ data: true, error: null });

      // Public route redirects to /mantenimiento when killswitch is active
      const publicRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/catalogo")
      );
      expect(publicRes.status).toBe(307);
      expect(publicRes.headers.get("location")).toContain("/mantenimiento");

      // /admin/login and /auth/callback must NOT redirect to /mantenimiento
      const loginRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/admin/login")
      );
      expect(loginRes.status).toBe(200);
      expect(loginRes.headers.get("location")).toBeNull();

      const callbackRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/auth/callback")
      );
      expect(callbackRes.status).toBe(200);
      expect(callbackRes.headers.get("location")).toBeNull();

      // Unauthenticated /admin and /admin/settings do NOT go to /mantenimiento; they redirect to /admin/login via getUser()
      mockServerGetUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });
      const adminAnonRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/admin")
      );
      expect(adminAnonRes.status).toBe(307);
      expect(adminAnonRes.headers.get("location")).toContain("/admin/login");
      expect(adminAnonRes.headers.get("location")).not.toContain(
        "/mantenimiento"
      );

      const settingsAnonRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/admin/settings")
      );
      expect(settingsAnonRes.status).toBe(307);
      expect(settingsAnonRes.headers.get("location")).toContain(
        "/admin/login?redirectTo=%2Fadmin%2Fsettings"
      );

      // Authenticated admin accesses /admin/settings cleanly even with killswitch active
      mockServerGetUser.mockResolvedValueOnce({
        data: { user: { id: "admin-1", app_metadata: { role: "admin" } } },
        error: null,
      });
      const settingsAdminRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/admin/settings")
      );
      expect(settingsAdminRes.status).toBe(200);
      expect(mockServerGetUser).toHaveBeenCalled();
    });
  });

  describe("8. AuthContext.tsx & CuentaPageClient.tsx", () => {
    function AuthProbe() {
      const { user, profile, isAdmin, loading } = useAuth();
      return React.createElement(
        "div",
        null,
        React.createElement(
          "span",
          { "data-testid": "loading" },
          String(loading)
        ),
        React.createElement(
          "span",
          { "data-testid": "is-admin" },
          String(isAdmin)
        ),
        React.createElement(
          "span",
          { "data-testid": "profile-role" },
          profile?.role ?? "none"
        ),
        React.createElement(
          "span",
          { "data-testid": "user-id" },
          user?.id ?? "none"
        )
      );
    }

    it("uses getUser() (never getSession()), ignores profiles.role='admin' when app_metadata.role !== 'admin', purges legacy sessionStorage keys, and drives CuentaPageClient via useAuth().isAdmin", async () => {
      window.sessionStorage.setItem("liss_user", '{"id":"stale"}');
      window.sessionStorage.setItem("liss_profile", '{"role":"admin"}');
      window.sessionStorage.setItem("liss_auth_cache_time", "999999");

      mockClientGetUser.mockResolvedValue({
        data: {
          user: {
            id: "user-123",
            email: "cliente@ejemplo.com",
            app_metadata: { role: "user" },
            user_metadata: { full_name: "Cliente Prueba" },
          },
        },
        error: null,
      });
      mockProfileSingle.mockResolvedValue({
        data: { id: "user-123", role: "admin", email: "cliente@ejemplo.com" },
        error: null,
      });

      render(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(AuthProbe),
          React.createElement(CuentaPageClient)
        )
      );

      await waitFor(() => {
        expect(screen.getByTestId("loading")).toHaveTextContent("false");
        expect(screen.getByTestId("user-id")).toHaveTextContent("user-123");
      });

      expect(mockClientGetUser).toHaveBeenCalled();
      expect(mockClientGetSession).not.toHaveBeenCalled();

      // profiles.role = "admin" must NOT grant isAdmin = true
      expect(screen.getByTestId("is-admin")).toHaveTextContent("false");
      expect(screen.getByTestId("profile-role")).toHaveTextContent("user");
      expect(screen.queryByText("Ir al Panel Admin")).toBeNull();

      // Legacy sessionStorage keys purged and never repopulated
      expect(window.sessionStorage.getItem("liss_user")).toBeNull();
      expect(window.sessionStorage.getItem("liss_profile")).toBeNull();
      expect(window.sessionStorage.getItem("liss_auth_cache_time")).toBeNull();

      cleanup();

      // When app_metadata.role === "admin", CuentaPageClient shows admin panel
      mockClientGetUser.mockResolvedValue({
        data: {
          user: {
            id: "admin-1",
            email: "admin@ejemplo.com",
            app_metadata: { role: "admin" },
            user_metadata: { full_name: "Admin Liss" },
          },
        },
        error: null,
      });
      mockProfileSingle.mockResolvedValue({ data: null, error: null });

      render(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(CuentaPageClient)
        )
      );

      await waitFor(() => {
        expect(screen.getByText("Ir al Panel Admin")).toBeInTheDocument();
      });
    });

    it("keeps onAuthStateChange synchronous to avoid Supabase GoTrue Web Lock deadlocks and defers getUser() verification outside INITIAL_SESSION", async () => {
      let authCallback:
        | ((event: string, session: unknown) => unknown)
        | undefined;
      mockClientOnAuthStateChange.mockImplementation(
        (cb: (event: string, session: unknown) => unknown) => {
          authCallback = cb;
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        }
      );

      mockClientGetUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      render(
        React.createElement(AuthProvider, null, React.createElement(AuthProbe))
      );

      await waitFor(() => {
        expect(authCallback).toBeTypeOf("function");
      });

      const initialCallCount = mockClientGetUser.mock.calls.length;
      const fakeSession = {
        access_token: "tok",
        user: { id: "user-sync-1" },
      };

      // INITIAL_SESSION must return synchronously (not a Promise) without calling getUser() again
      const initResult = authCallback!("INITIAL_SESSION", fakeSession);
      expect(initResult).toBeUndefined();
      expect(mockClientGetUser.mock.calls.length).toBe(initialCallCount);

      // SIGNED_IN must ALSO return synchronously (no Promise held inside Web Lock),
      // not call getUser() synchronously inside the callback, and defer verification to setTimeout(..., 0)
      mockClientGetUser.mockResolvedValue({
        data: {
          user: {
            id: "user-sync-2",
            email: "sync@ejemplo.com",
            app_metadata: { role: "user" },
          },
        },
        error: null,
      });

      const signInResult = authCallback!("SIGNED_IN", {
        access_token: "tok2",
        user: { id: "user-sync-2" },
      });
      expect(signInResult).toBeUndefined();
      expect(mockClientGetUser.mock.calls.length).toBe(initialCallCount);

      await waitFor(() => {
        expect(screen.getByTestId("user-id")).toHaveTextContent("user-sync-2");
      });
      // Deferred verification runs in macrotask (+1) and Effect 2 fetchProfile also verifies (+1)
      expect(mockClientGetUser.mock.calls.length).toBeGreaterThanOrEqual(
        initialCallCount + 1
      );
    });
  });

  describe("9. src/lib/whatsapp.ts sanitization & encoding", () => {
    it("sanitizes free-text fields, strips control bytes, rejects non-HTTP(S) URLs, sanitizes phone digits, and encodes parameters with encodeURIComponent()", () => {
      expect(
        sanitizeWhatsAppText("  Hola\x00\x07 mundo\n\n\n\ncon   espacios  ", 25)
      ).toBe("Hola mundo\n\ncon espacios");

      expect(sanitizeWhatsAppUrlField("javascript:alert(1)")).toBe("");
      expect(sanitizeWhatsAppUrlField("data:text/html,<script>")).toBe("");
      expect(
        sanitizeWhatsAppUrlField("https://user:pass@confeccionesliss.com/p")
      ).toBe("");
      expect(
        sanitizeWhatsAppUrlField("https://www.confeccionesliss.com/p\nX")
      ).toBe("");
      expect(
        sanitizeWhatsAppUrlField("https://www.confeccionesliss.com/catalogo")
      ).toBe("https://www.confeccionesliss.com/catalogo");

      const quoteUrl = buildQuoteUrl(
        {
          productName: "Scrub\x00 Médico",
          sector: "scrubs",
          customNote: "Bordado\x07 especial & talla\n\n\n\nM",
          productUrl: "javascript:evil()",
        },
        "+503 7331-7181"
      );
      expect(quoteUrl).toContain("phone=50373317181");
      expect(quoteUrl).not.toContain("javascript:");
      expect(quoteUrl).not.toContain("%00");
      expect(quoteUrl).toContain(
        encodeURIComponent("Bordado especial & talla")
      );

      const cartMsg = buildCartWhatsAppMessage({
        items: [
          {
            product: { name: "Camisa\x00 Polo", price: 15 },
            quantity: 2,
            note: "Sin\x1F control",
          },
        ],
        originUrl: "ftp://bad.example/file",
      });
      expect(cartMsg).toContain("Camisa Polo");
      expect(cartMsg).toContain("Sin control");
      expect(cartMsg).not.toContain("ftp://");

      const built = buildWhatsAppUrl("abc", "Hola & 100%");
      expect(built.url).toContain("phone=50373317181");
      expect(built.url).toContain(`text=${encodeURIComponent("Hola & 100%")}`);
    });
  });

  describe("10. send-push SSRF allowlist, SQL deliverables & dead-file removal", () => {
    it("enforces strict push endpoint allowlist and redirect:error in supabase/functions/send-push/index.ts", () => {
      const isAllowedPushEndpoint = loadIsAllowedPushEndpoint();

      // Official Web Push endpoints allowed
      expect(
        isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/abc123")
      ).toBe(true);
      expect(
        isAllowedPushEndpoint(
          "https://updates.push.services.mozilla.com/wpush/v2/xyz"
        )
      ).toBe(true);
      expect(
        isAllowedPushEndpoint("https://wns2-bn2p.notify.windows.com/w/?t=1")
      ).toBe(true);
      expect(isAllowedPushEndpoint("https://web.push.apple.com/QAbc123")).toBe(
        true
      );

      // SSRF vectors blocked
      const blocked = [
        "http://fcm.googleapis.com/fcm/send/abc",
        "https://localhost/push",
        "https://127.0.0.1/push",
        "https://169.254.169.254/latest/meta-data/",
        "https://10.0.0.1/internal",
        "https://192.168.1.50/hook",
        "https://[::1]/push",
        "https://service.local/push",
        "https://metadata.google.internal/computeMetadata/v1/",
        "https://fcm.googleapis.com:8443/fcm/send/abc",
        "https://user:pass@fcm.googleapis.com/fcm/send/abc",
        "https://evil.com/fcm.googleapis.com",
      ];
      for (const badUrl of blocked) {
        expect(isAllowedPushEndpoint(badUrl), badUrl).toBe(false);
      }

      const sendPushSource = fs.readFileSync(
        path.resolve(process.cwd(), "supabase/functions/send-push/index.ts"),
        "utf8"
      );
      expect(sendPushSource).toContain('redirect: "error"');
      expect(sendPushSource).toContain("isAllowedPushEndpoint(sub.endpoint)");
      expect(sendPushSource).toContain('error: "Internal server error"');
    });

    it("verifies existence and idempotency structure of the 3 SQL scripts", () => {
      const auditPath = path.resolve(
        process.cwd(),
        "supabase/audits/20261215_rls_storage_audit.sql"
      );
      const hardeningPath = path.resolve(
        process.cwd(),
        "supabase/migrations/20261215_tarea7_rls_storage_hardening.sql"
      );
      const cleanupPath = path.resolve(
        process.cwd(),
        "supabase/migrations/20261215_cleanup_anomalous_google_reviews.sql"
      );

      expect(fs.existsSync(auditPath)).toBe(true);
      expect(fs.existsSync(hardeningPath)).toBe(true);
      expect(fs.existsSync(cleanupPath)).toBe(true);

      const auditSql = fs.readFileSync(auditPath, "utf8");
      expect(auditSql).toMatch(/\bSELECT\b/i);
      expect(auditSql).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER)\b/i);

      const hardeningSql = fs.readFileSync(hardeningPath, "utf8");
      expect(hardeningSql).toContain("BEGIN;");
      expect(hardeningSql).toContain("COMMIT;");
      expect(hardeningSql).toContain("DROP POLICY IF EXISTS");
      expect(hardeningSql).toContain("to_regclass(");
      expect(hardeningSql).toContain("generate_whatsapp_message");

      const cleanupSql = fs.readFileSync(cleanupPath, "utf8");
      expect(cleanupSql).toContain("BEGIN;");
      expect(cleanupSql).toContain("COMMIT;");
      expect(cleanupSql).toContain("to_regclass('public.google_reviews')");
      expect(cleanupSql).toContain("pepa pig");
    });

    it("verifies dead files were removed", () => {
      const removedFiles = [
        "src/components/empresa/PerfilDetalleClient.tsx",
        "src/mocks/handlers.ts",
        "src/app/_loading.tsx",
        "src/app/(public)/_loading.tsx",
        "public/sw.js",
      ];
      for (const rel of removedFiles) {
        expect(
          fs.existsSync(path.resolve(process.cwd(), rel)),
          `${rel} should be deleted`
        ).toBe(false);
      }
    });
  });
});
