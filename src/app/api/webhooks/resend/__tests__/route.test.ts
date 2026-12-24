// @vitest-environment node
import crypto from "node:crypto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";

const TEST_RAW_SECRET = Buffer.from(
  "resend_route_test_secret_32byte!",
  "utf8"
).toString("base64");
const TEST_WHSEC = `whsec_${TEST_RAW_SECRET}`;

const { mockEnv } = vi.hoisted(() => ({
  mockEnv: {
    NODE_ENV: "production" as "development" | "test" | "production",
    RESEND_WEBHOOK_SECRET: "" as string | undefined,
    RESEND_RECEIVING_API_KEY: undefined as string | undefined,
    RESEND_API_KEY: undefined as string | undefined,
  },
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

function signPayload(params: {
  rawBody: string;
  svixId?: string;
  svixTimestamp?: string;
  whsec?: string;
}): { svixId: string; svixTimestamp: string; svixSignature: string } {
  const svixId = params.svixId ?? "msg_test_webhook_001";
  const svixTimestamp =
    params.svixTimestamp ?? String(Math.floor(Date.now() / 1000));
  const key = Buffer.from(
    (params.whsec ?? TEST_WHSEC).replace(/^whsec_/, ""),
    "base64"
  );
  const sig = crypto
    .createHmac("sha256", key)
    .update(`${svixId}.${svixTimestamp}.${params.rawBody}`)
    .digest("base64");

  return {
    svixId,
    svixTimestamp,
    svixSignature: `v1,${sig}`,
  };
}

function makeSignedPostRequest(options: {
  body: unknown;
  rawBodyOverride?: string;
  headers?: Record<string, string>;
  svixTimestamp?: string;
  svixSignatureOverride?: string;
}): NextRequest {
  const rawBody =
    options.rawBodyOverride ??
    (typeof options.body === "string"
      ? options.body
      : JSON.stringify(options.body));

  const signed = signPayload({
    rawBody,
    svixTimestamp: options.svixTimestamp,
  });

  const headers = new Headers({
    "content-type": "application/json",
    "svix-id": signed.svixId,
    "svix-timestamp": signed.svixTimestamp,
    "svix-signature": options.svixSignatureOverride ?? signed.svixSignature,
    ...(options.headers ?? {}),
  });

  return new NextRequest(
    "https://www.confeccionesliss.com/api/webhooks/resend",
    {
      method: "POST",
      headers,
      body: rawBody,
    }
  );
}

describe("POST / GET /api/webhooks/resend", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockEnv.NODE_ENV = "production";
    mockEnv.RESEND_WEBHOOK_SECRET = TEST_WHSEC;
    mockEnv.RESEND_RECEIVING_API_KEY = undefined;
    mockEnv.RESEND_API_KEY = undefined;
  });

  afterEach(() => {
    global.fetch = originalFetch;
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

  describe("Configuration, payload limits, and Svix verification", () => {
    it("returns 503 fail-closed when RESEND_WEBHOOK_SECRET is missing", async () => {
      mockEnv.RESEND_WEBHOOK_SECRET = undefined;
      const fetchSpy = vi.fn();
      global.fetch = fetchSpy as unknown as typeof fetch;

      const req = makeSignedPostRequest({
        body: { type: "email.received", data: {} },
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(503);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json.ok).toBe(false);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("returns 413 when Content-Length or UTF-8 body exceeds 256KB (262144 bytes)", async () => {
      const oversizedHeaderReq = makeSignedPostRequest({
        body: { type: "email.received", data: {} },
        headers: { "content-length": String(262_145) },
      });
      const headerRes = await POST(oversizedHeaderReq);
      expect(headerRes.status).toBe(413);
      expect(headerRes.headers.get("Cache-Control")).toBe("no-store");

      const largeBody = JSON.stringify({
        type: "email.received",
        data: {
          to: ["soporte@confeccionesliss.com"],
          text: "a".repeat(262_200),
        },
      });
      const bodyRes = await POST(
        makeSignedPostRequest({
          body: null,
          rawBodyOverride: largeBody,
        })
      );
      expect(bodyRes.status).toBe(413);
      expect(bodyRes.headers.get("Cache-Control")).toBe("no-store");
    });

    it("returns 401 when Svix signature headers are missing or invalid", async () => {
      const unsignedReq = new NextRequest(
        "https://www.confeccionesliss.com/api/webhooks/resend",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ type: "email.received", data: {} }),
        }
      );
      const missingRes = await POST(unsignedReq);
      expect(missingRes.status).toBe(401);
      expect(missingRes.headers.get("Cache-Control")).toBe("no-store");

      const badSigReq = makeSignedPostRequest({
        body: { type: "email.received", data: {} },
        svixSignatureOverride: "v1,aW52YWxpZHNpZ25hdHVyZQ==",
      });
      const badSigRes = await POST(badSigReq);
      expect(badSigRes.status).toBe(401);
      expect(badSigRes.headers.get("Cache-Control")).toBe("no-store");
    });

    it("returns 401 for non-digit svix-timestamp or expired timestamp (>300s)", async () => {
      const nonDigitReq = makeSignedPostRequest({
        body: { type: "email.received", data: {} },
        svixTimestamp: "1766600000abc",
      });
      const nonDigitRes = await POST(nonDigitReq);
      expect(nonDigitRes.status).toBe(401);
      expect(nonDigitRes.headers.get("Cache-Control")).toBe("no-store");

      const staleTimestamp = String(Math.floor(Date.now() / 1000) - 360);
      const expiredReq = makeSignedPostRequest({
        body: { type: "email.received", data: {} },
        svixTimestamp: staleTimestamp,
      });
      const expiredRes = await POST(expiredReq);
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.headers.get("Cache-Control")).toBe("no-store");
    });

    it("returns 400 for malformed JSON or invalid webhook schema", async () => {
      const malformedRes = await POST(
        makeSignedPostRequest({
          body: null,
          rawBodyOverride: "{not-json",
        })
      );
      expect(malformedRes.status).toBe(400);
      expect(malformedRes.headers.get("Cache-Control")).toBe("no-store");

      const invalidSchemaRes = await POST(
        makeSignedPostRequest({
          body: { event: "email.received" },
        })
      );
      expect(invalidSchemaRes.status).toBe(400);
      expect(invalidSchemaRes.headers.get("Cache-Control")).toBe("no-store");
    });

    it("returns 200 { ok: true, ignored: true } for non-email.received events", async () => {
      const req = makeSignedPostRequest({
        body: {
          type: "email.sent",
          data: {
            email_id: "email_outbound_1",
            from: "notificaciones@confeccionesliss.com",
            to: ["cliente@example.com"],
          },
        },
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json).toMatchObject({
        ok: true,
        ignored: true,
        type: "email.sent",
      });
    });

    it("handles null values in to/cc/bcc/reply_to cleanly", async () => {
      const allowedReq = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_null_fields_allow",
            from: "Cliente <cliente@example.com>",
            to: ["soporte@confeccionesliss.com"],
            cc: null,
            bcc: null,
            reply_to: null,
            headers: {
              "Authentication-Results":
                "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=example.com",
            },
            text: "Hola, consulta de uniforme.",
          },
        },
      });
      const allowedRes = await POST(allowedReq);
      const allowedJson = await allowedRes.json();
      expect(allowedRes.status).toBe(200);
      expect(allowedJson.allowed).toBe(true);
      expect(allowedJson.decision).toBe("allow");

      const emptyRecipientsReq = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_null_recipients",
            from: "Someone <someone@example.com>",
            to: null,
            cc: null,
            bcc: null,
            reply_to: null,
            headers: {},
            text: "No recipients.",
          },
        },
      });
      const emptyRes = await POST(emptyRecipientsReq);
      const emptyJson = await emptyRes.json();
      expect(emptyRes.status).toBe(200);
      expect(emptyJson.allowed).toBe(false);
      expect(emptyJson.blocked).toBe(true);
      expect(emptyJson.decision).toBe("reject");
    });
  });

  describe("Resend Receiving API hydration", () => {
    it("prefers RESEND_RECEIVING_API_KEY over RESEND_API_KEY and hydrates when headers lack authentication-results", async () => {
      mockEnv.RESEND_RECEIVING_API_KEY = "re_receiving_only_key";
      mockEnv.RESEND_API_KEY = "re_sending_only_key";

      const mockFetch = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              id: "17926f05-477c-461d-87ce-adeb3ff36765",
              from: '"OpenAI Support" <openai-legal@openai.com>',
              to: ["soporte@confeccionesliss.com"],
              headers: {
                "Authentication-Results":
                  "receive.forge.rmta.net; spf=fail smtp.mailfrom=openai-legal@openai.com; dkim=none; dmarc=fail (p=reject) header.from=openai.com",
              },
              html: '<a href="https://script.google.com/macros/s/AKfycbzWUSpb/exec">Verify</a>',
            },
          }),
          { status: 200 }
        )
      );
      global.fetch = mockFetch as unknown as typeof fetch;

      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "17926f05-477c-461d-87ce-adeb3ff36765",
            from: '"OpenAI Support" <openai-legal@openai.com>',
            to: ["soporte@confeccionesliss.com"],
            subject: "Verify OpenAI",
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(
        "https://api.resend.com/emails/receiving/17926f05-477c-461d-87ce-adeb3ff36765"
      );
      expect((init.headers as Record<string, string>).Authorization).toBe(
        "Bearer re_receiving_only_key"
      );
      expect(res.status).toBe(200);
      expect(json.allowed).toBe(false);
      expect(json.blocked).toBe(true);
      expect(json.decision).toBe("reject");
    });

    it("falls back to RESEND_API_KEY and supports top-level Receiving API response shape when body html/text are absent", async () => {
      mockEnv.RESEND_RECEIVING_API_KEY = undefined;
      mockEnv.RESEND_API_KEY = "re_fallback_api_key";

      const mockFetch = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            id: "email_openai_official_top",
            from: "OpenAI <noreply@tm.openai.com>",
            to: ["negocios@confeccionesliss.com"],
            headers: {
              "Authentication-Results":
                "receive.forge.rmta.net; spf=pass; dkim=pass header.d=tm.openai.com; dmarc=pass (p=reject) header.from=tm.openai.com",
            },
            text: "Your official OpenAI workspace statement is ready.",
          }),
          { status: 200 }
        )
      );
      global.fetch = mockFetch as unknown as typeof fetch;

      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_openai_official_top",
            from: "OpenAI <noreply@tm.openai.com>",
            to: ["negocios@confeccionesliss.com"],
            headers: {},
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect((init.headers as Record<string, string>).Authorization).toBe(
        "Bearer re_fallback_api_key"
      );
      expect(res.status).toBe(200);
      expect(json.allowed).toBe(true);
      expect(json.blocked).toBe(false);
      expect(json.decision).toBe("allow");
    });

    it("preserves webhook recipients without dropping cc/to when Receiving API omits them", async () => {
      mockEnv.RESEND_RECEIVING_API_KEY = "re_receiving_only_key";

      const mockFetch = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              id: "email_mixed_preserved",
              to: ["soporte@confeccionesliss.com"],
              headers: {
                "Authentication-Results":
                  "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=example.com",
              },
              text: "Hello",
            },
          }),
          { status: 200 }
        )
      );
      global.fetch = mockFetch as unknown as typeof fetch;

      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_mixed_preserved",
            from: "Vendor <vendor@example.com>",
            to: ["soporte@confeccionesliss.com"],
            cc: ["info@confeccionesliss.com"],
            subject: "Mixed recipients",
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.allowed).toBe(false);
      expect(json.blocked).toBe(true);
      expect(json.decision).toBe("reject");
    });

    it("skips Receiving API hydration when headers already include authentication-results and body is present", async () => {
      mockEnv.RESEND_RECEIVING_API_KEY = "re_receiving_only_key";
      const fetchSpy = vi.fn();
      global.fetch = fetchSpy as unknown as typeof fetch;

      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_complete_payload",
            from: "Cliente <cliente@example.com>",
            to: ["soporte@confeccionesliss.com"],
            headers: {
              "Authentication-Results":
                "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=example.com",
            },
            text: "Consulta completa.",
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(res.status).toBe(200);
      expect(json.allowed).toBe(true);
      expect(json.decision).toBe("allow");
    });

    it("fails closed on OpenAI claim if Receiving API hydration fails", async () => {
      mockEnv.RESEND_RECEIVING_API_KEY = "re_receiving_only_key";
      global.fetch = vi
        .fn()
        .mockResolvedValue(
          new Response("upstream error", { status: 500 })
        ) as unknown as typeof fetch;

      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_hydration_fail",
            from: '"OpenAI" <noreply@openai.com>',
            to: ["soporte@confeccionesliss.com"],
            text: "Verify your account.",
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.allowed).toBe(false);
      expect(json.blocked).toBe(true);
      expect(json.decision).toBe("reject");
    });
  });

  describe("R2 & R3 end-to-end signed email.received webhook decisions", () => {
    it("returns 200 decision=reject for Campaign B spoofed OpenAI PHP relay email to soporte@", async () => {
      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "aa7541cb-4326-4578-a66f-4c220ad05642",
            from: '"ChatGPT OpenAI" <noreply@tm.openai.com>',
            to: ["soporte@confeccionesliss.com"],
            reply_to: ["my@tm.openai.com"],
            subject: "ChatGPT Payment Action",
            headers: {
              "Return-Path": "<noreply@nordnet.de>",
              "X-PHP-Originating-Script": "0:bghgD4HNs3.php",
              "Authentication-Results":
                "receive.forge.rmta.net; spf=fail smtp.mailfrom=noreply@nordnet.de; dkim=none; dmarc=fail (p=reject) header.from=tm.openai.com",
            },
            html: '<a href="https://ai.chatgpt-openai.one/">Update</a>',
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json).toMatchObject({
        ok: true,
        allowed: false,
        blocked: true,
        decision: "reject",
      });
    });

    it("returns 200 decision=reject for unauthorized recipient notificaciones@confeccionesliss.com", async () => {
      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_unauth_notificaciones",
            from: "Someone <someone@example.com>",
            to: ["notificaciones@confeccionesliss.com"],
            headers: {
              "Authentication-Results":
                "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=example.com",
            },
            text: "Reply to notification",
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toMatchObject({
        ok: true,
        allowed: false,
        blocked: true,
        decision: "reject",
      });
    });

    it("returns 200 decision=allow for official authenticated OpenAI email to negocios@confeccionesliss.com", async () => {
      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_official_openai_ok",
            from: "OpenAI <noreply@tm.openai.com>",
            to: ["negocios@confeccionesliss.com"],
            reply_to: ["support@openai.com"],
            subject: "Your OpenAI Invoice",
            headers: {
              "Authentication-Results":
                "receive.forge.rmta.net; spf=pass; dkim=pass header.d=tm.openai.com; dmarc=pass (p=reject) header.from=tm.openai.com",
            },
            html: '<p>See <a href="https://platform.openai.com/billing">Billing</a></p>',
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json).toMatchObject({
        ok: true,
        allowed: true,
        blocked: false,
        decision: "allow",
        reason: "allowed_authenticated_openai",
        recipients: ["negocios@confeccionesliss.com"],
      });
    });
  });

  describe("Security regression suite (defect classes 1 & 2)", () => {
    it("1. resists Object.prototype header name DoS in signed webhook payload without throwing 500", async () => {
      const rawBody = JSON.stringify({
        type: "email.received",
        data: {
          email_id: "email_proto_header_dos",
          from: "Cliente <cliente@example.com>",
          to: ["soporte@confeccionesliss.com"],
          subject: "Consulta segura",
          text: "Mensaje normal",
        },
      }).replace(
        '"text":"Mensaje normal"',
        '"headers":{"Constructor":"a","ToString":"b","ValueOf":"c","HasOwnProperty":"d","__proto__":"e","Authentication-Results":"receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=example.com"},"text":"Mensaje normal"'
      );

      const res = await POST(
        makeSignedPostRequest({
          body: null,
          rawBodyOverride: rawBody,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json).toMatchObject({
        ok: true,
        allowed: true,
        blocked: false,
        decision: "allow",
      });
    });

    it("2. triggers Receiving API hydration when html and text are empty strings ('') and preserves hydrated phishing/sender fields", async () => {
      mockEnv.RESEND_RECEIVING_API_KEY = "re_receiving_only_key";

      const mockFetch = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              id: "email_empty_string_hydration",
              from: '"OpenAI Support" <noreply@openai.com>',
              to: ["soporte@confeccionesliss.com"],
              return_path: "<bounce@openai.com>",
              sender: "noreply@openai.com",
              subject: "Hydrated OpenAI Phish",
              headers: {
                "Authentication-Results":
                  "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass (p=reject) header.from=openai.com",
              },
              html: '<p>Verify <a href="https://script.google.com/macros/s/AKfycbzHydrated/exec">here</a></p>',
              text: "",
            },
          }),
          { status: 200 }
        )
      );
      global.fetch = mockFetch as unknown as typeof fetch;

      const req = makeSignedPostRequest({
        body: {
          type: "email.received",
          data: {
            email_id: "email_empty_string_hydration",
            from: '"OpenAI Support" <noreply@openai.com>',
            to: ["soporte@confeccionesliss.com"],
            subject: "",
            headers: {
              "Authentication-Results":
                "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass (p=reject) header.from=openai.com",
            },
            html: "",
            text: "",
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(json).toMatchObject({
        ok: true,
        allowed: false,
        blocked: true,
        decision: "reject",
        reason: "openai_phishing_indicators",
      });
    });
  });
});
