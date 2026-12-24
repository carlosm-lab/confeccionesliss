// @vitest-environment node
import crypto from "node:crypto";
import { describe, it, expect } from "vitest";

import {
  ALLOWED_INBOUND_RECIPIENTS,
  verifyResendWebhookSignature,
  evaluateInboundRecipients,
  evaluateInboundEmailPolicy,
  parseAuthenticationResults,
  normalizeHeaders,
} from "@/lib/resendInboundSecurity";

const TEST_RAW_SECRET = Buffer.from(
  "resend_test_secret_key_32bytes_ok!",
  "utf8"
).toString("base64");
const TEST_WHSEC = `whsec_${TEST_RAW_SECRET}`;

function signSvixPayload(params: {
  svixId: string;
  svixTimestamp: string;
  rawBody: string;
  whsec?: string;
}): string {
  const secretBase64 = (params.whsec ?? TEST_WHSEC).replace(/^whsec_/, "");
  const key = Buffer.from(secretBase64, "base64");
  const signedContent = `${params.svixId}.${params.svixTimestamp}.${params.rawBody}`;
  const signature = crypto
    .createHmac("sha256", key)
    .update(signedContent)
    .digest("base64");
  return `v1,${signature}`;
}

describe("resendInboundSecurity", () => {
  describe("exported contract", () => {
    it("exports ALLOWED_INBOUND_RECIPIENTS with only negocios@ and soporte@ and all required functions", () => {
      expect(ALLOWED_INBOUND_RECIPIENTS).toBeInstanceOf(Set);
      expect(Array.from(ALLOWED_INBOUND_RECIPIENTS).sort()).toEqual([
        "negocios@confeccionesliss.com",
        "soporte@confeccionesliss.com",
      ]);
      expect(typeof verifyResendWebhookSignature).toBe("function");
      expect(typeof evaluateInboundRecipients).toBe("function");
      expect(typeof evaluateInboundEmailPolicy).toBe("function");
      expect(typeof parseAuthenticationResults).toBe("function");
      expect(typeof normalizeHeaders).toBe("function");
    });
  });

  describe("verifyResendWebhookSignature", () => {
    const fixedNowMs = 1_766_600_000_000;
    const validTs = String(Math.floor(fixedNowMs / 1000));
    const svixId = "msg_2testWebhookId123";
    const rawBody = JSON.stringify({ type: "email.received", data: {} });

    it("accepts a valid Svix HMAC-SHA256 signature (including multiple space-separated signatures)", () => {
      const validSig = signSvixPayload({
        svixId,
        svixTimestamp: validTs,
        rawBody,
      });

      const direct = verifyResendWebhookSignature({
        rawBody,
        headers: {
          "Svix-Id": svixId,
          "Svix-Timestamp": validTs,
          "Svix-Signature": validSig,
        },
        secret: TEST_WHSEC,
        nowMs: fixedNowMs,
      });
      expect(direct).toEqual({ ok: true });

      const rotated = verifyResendWebhookSignature({
        rawBody,
        headers: new Headers({
          "svix-id": svixId,
          "svix-timestamp": validTs,
          "svix-signature": `v1,aW52YWxpZHNpZ25hdHVyZQ== ${validSig}`,
        }),
        secret: TEST_WHSEC,
        nowMs: fixedNowMs,
      });
      expect(rotated).toEqual({ ok: true });
    });

    it("fails closed when webhook secret is missing or empty", () => {
      const validSig = signSvixPayload({
        svixId,
        svixTimestamp: validTs,
        rawBody,
      });

      const result = verifyResendWebhookSignature({
        rawBody,
        headers: {
          "svix-id": svixId,
          "svix-timestamp": validTs,
          "svix-signature": validSig,
        },
        secret: undefined,
        nowMs: fixedNowMs,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toBe("missing_webhook_secret");
      }
    });

    it("rejects missing Svix headers", () => {
      const result = verifyResendWebhookSignature({
        rawBody,
        headers: {
          "svix-id": svixId,
          "svix-timestamp": validTs,
        },
        secret: TEST_WHSEC,
        nowMs: fixedNowMs,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toBe("missing_signature_headers");
      }
    });

    it.each([
      "1766600000abc",
      "not-a-number",
      "-1766600000",
      "1766600000.5",
      "",
    ])("rejects non-digit svix-timestamp %j", (badTimestamp) => {
      const result = verifyResendWebhookSignature({
        rawBody,
        headers: {
          "svix-id": svixId,
          "svix-timestamp": badTimestamp,
          "svix-signature": "v1,AAAA",
        },
        secret: TEST_WHSEC,
        nowMs: fixedNowMs,
      });

      expect(result.ok).toBe(false);
    });

    it("rejects expired or far-future timestamps outside +/-300s skew", () => {
      const expiredTs = String(Math.floor(fixedNowMs / 1000) - 301);
      const expiredSig = signSvixPayload({
        svixId,
        svixTimestamp: expiredTs,
        rawBody,
      });

      const expiredResult = verifyResendWebhookSignature({
        rawBody,
        headers: {
          "svix-id": svixId,
          "svix-timestamp": expiredTs,
          "svix-signature": expiredSig,
        },
        secret: TEST_WHSEC,
        nowMs: fixedNowMs,
      });

      expect(expiredResult.ok).toBe(false);
      if (!expiredResult.ok) {
        expect(expiredResult.reason).toBe("expired_timestamp");
      }

      const futureTs = String(Math.floor(fixedNowMs / 1000) + 301);
      const futureSig = signSvixPayload({
        svixId,
        svixTimestamp: futureTs,
        rawBody,
      });

      const futureResult = verifyResendWebhookSignature({
        rawBody,
        headers: {
          "svix-id": svixId,
          "svix-timestamp": futureTs,
          "svix-signature": futureSig,
        },
        secret: TEST_WHSEC,
        nowMs: fixedNowMs,
      });

      expect(futureResult.ok).toBe(false);
      if (!futureResult.ok) {
        expect(futureResult.reason).toBe("expired_timestamp");
      }
    });

    it("rejects tampered body or wrong HMAC signature", () => {
      const validSig = signSvixPayload({
        svixId,
        svixTimestamp: validTs,
        rawBody,
      });

      const result = verifyResendWebhookSignature({
        rawBody: `${rawBody} `,
        headers: {
          "svix-id": svixId,
          "svix-timestamp": validTs,
          "svix-signature": validSig,
        },
        secret: TEST_WHSEC,
        nowMs: fixedNowMs,
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toBe("invalid_signature");
      }
    });
  });

  describe("normalizeHeaders", () => {
    it("normalizes case, preserves multi-value headers as string[], and unfolds RFC 5322 folded lines", () => {
      const fromArray = normalizeHeaders([
        {
          name: "Authentication-Results",
          value: "upstream.mx; dmarc=pass\r\n\theader.from=openai.com",
        },
        {
          name: "authentication-results",
          value:
            "receive.forge.rmta.net;\r\n spf=fail;\r\n dkim=none;\r\n dmarc=fail (p=reject)",
        },
        { name: "X-PHP-Originating-Script", value: "0:bghgD4HNs3.php" },
      ]);

      expect(fromArray["authentication-results"]).toEqual([
        "upstream.mx; dmarc=pass header.from=openai.com",
        "receive.forge.rmta.net; spf=fail; dkim=none; dmarc=fail (p=reject)",
      ]);
      expect(fromArray["x-php-originating-script"]).toEqual([
        "0:bghgD4HNs3.php",
      ]);

      const fromRecord = normalizeHeaders({
        "Authentication-Results": [
          "mx1.example; dmarc=pass",
          "receive.forge.rmta.net;\n   dmarc=fail (p=reject)",
        ],
        "Return-Path": "<noreply@nordnet.de>",
      });

      expect(fromRecord["authentication-results"]).toEqual([
        "mx1.example; dmarc=pass",
        "receive.forge.rmta.net; dmarc=fail (p=reject)",
      ]);
      expect(fromRecord["return-path"]).toEqual(["<noreply@nordnet.de>"]);
    });
  });

  describe("R2 — Exclusive Recipient Filtering (evaluateInboundRecipients)", () => {
    it.each([
      {
        label: "negocios@confeccionesliss.com",
        input: { to: ["negocios@confeccionesliss.com"] },
        expected: ["negocios@confeccionesliss.com"],
      },
      {
        label: "soporte@confeccionesliss.com",
        input: { to: ["soporte@confeccionesliss.com"] },
        expected: ["soporte@confeccionesliss.com"],
      },
      {
        label: 'display name "Soporte <soporte@confeccionesliss.com>"',
        input: { to: "Soporte <soporte@confeccionesliss.com>" },
        expected: ["soporte@confeccionesliss.com"],
      },
      {
        label: "uppercase variants",
        input: {
          to: ["SOPORTE@CONFECCIONESLISS.COM"],
          cc: ["Negocios@ConfeccionesLiss.com"],
        },
        expected: [
          "negocios@confeccionesliss.com",
          "soporte@confeccionesliss.com",
        ],
      },
      {
        label: "both allowed recipients together",
        input: {
          to: ["negocios@confeccionesliss.com", "soporte@confeccionesliss.com"],
        },
        expected: [
          "negocios@confeccionesliss.com",
          "soporte@confeccionesliss.com",
        ],
      },
    ])("allows $label", ({ input, expected }) => {
      const result = evaluateInboundRecipients(input);
      expect(result.allowed).toBe(true);
      expect(result.matchedAllowedRecipients.slice().sort()).toEqual(expected);
      expect(result.rejectedRecipients).toEqual([]);
    });

    it.each([
      {
        label: "notificaciones@confeccionesliss.com",
        input: { to: ["notificaciones@confeccionesliss.com"] },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label: "info@confeccionesliss.com",
        input: { to: ["info@confeccionesliss.com"] },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label: "ceo@confeccionesliss.com",
        input: { to: ["ceo@confeccionesliss.com"] },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label: "contacto@confeccionesliss.com",
        input: { to: ["contacto@confeccionesliss.com"] },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label: "subdomain notificaciones@mail.confeccionesliss.com",
        input: { to: ["notificaciones@mail.confeccionesliss.com"] },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label:
          'quoted display-name spoof "soporte@confeccionesliss.com" <attacker@evil.com>',
        input: {
          to: ['"soporte@confeccionesliss.com" <attacker@evil.com>'],
        },
        expectedReason: "recipient_not_allowed",
      },
      {
        label: "empty recipients",
        input: { to: [], cc: null, bcc: undefined },
        expectedReason: "no_recipients",
      },
      {
        label: "external-only recipients",
        input: { to: ["someone@gmail.com"] },
        expectedReason: "recipient_not_allowed",
      },
      {
        label: "mixed to: soporte@ + notificaciones@",
        input: {
          to: [
            "soporte@confeccionesliss.com",
            "notificaciones@confeccionesliss.com",
          ],
        },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label: "mixed to: soporte@ with cc: info@",
        input: {
          to: ["soporte@confeccionesliss.com"],
          cc: ["info@confeccionesliss.com"],
        },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label: "mixed to: negocios@ with bcc: ceo@",
        input: {
          to: ["negocios@confeccionesliss.com"],
          bcc: ["ceo@confeccionesliss.com"],
        },
        expectedReason: "unauthorized_domain_recipient",
      },
      {
        label: "mixed to: soporte@ with deliveredTo: notificaciones@mail.",
        input: {
          to: ["soporte@confeccionesliss.com"],
          deliveredTo: "notificaciones@mail.confeccionesliss.com",
        },
        expectedReason: "unauthorized_domain_recipient",
      },
    ])("rejects $label", ({ input, expectedReason }) => {
      const result = evaluateInboundRecipients(input);
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe(expectedReason);
    });
  });

  describe("R3 — Spoofed OpenAI Attacks & Phishing (evaluateInboundEmailPolicy)", () => {
    it("rejects Campaign A audit sample 17926f05 (openai-legal@openai.com -> info@)", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI Support" <openai-legal@openai.com>',
        to: ["info@confeccionesliss.com"],
        subject: "Action Required: Verify your OpenAI organization",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=fail smtp.mailfrom=openai-legal@openai.com; dkim=none; dmarc=fail (p=reject) header.from=openai.com",
        },
        html: '<p>Verify now: <a href="https://script.google.com/macros/s/AKfycbzWUSpbExample123/exec">OpenAI Portal</a></p>',
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("rejects Campaign A audit sample 1d16b706 (openai-developers@openai.com -> ceo@)", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI Support" <openai-developers@openai.com>',
        to: ["ceo@confeccionesliss.com"],
        subject: "Urgent API account compliance notice",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=fail smtp.mailfrom=openai-developers@openai.com; dkim=none; dmarc=fail (p=reject) header.from=openai.com",
        },
        text: "Complete check at https://script.google.com/macros/s/AKfycbzWUSpbExample456/exec",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("rejects Campaign A spoofed OpenAI even when addressed to allowed soporte@confeccionesliss.com", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI Support" <privacy@openai.com>',
        to: ["soporte@confeccionesliss.com"],
        subject: "OpenAI Privacy Notice",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=fail smtp.mailfrom=privacy@openai.com; dkim=none; dmarc=fail (p=reject) header.from=openai.com",
        },
        html: '<a href="https://script.google.com/macros/s/AKfycbzWUSpbExample789/exec">Click</a>',
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("rejects Campaign B audit sample aa7541cb (noreply@tm.openai.com -> soporte@ via nordnet.de PHP relay)", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"ChatGPT OpenAI" <noreply@tm.openai.com>',
        to: ["soporte@confeccionesliss.com"],
        subject: "ChatGPT Billing Update Required",
        headers: {
          "Reply-To": "my@tm.openai.com",
          "Return-Path": "<noreply@nordnet.de>",
          "X-PHP-Originating-Script": "0:bghgD4HNs3.php",
          "Authentication-Results":
            "receive.forge.rmta.net; spf=fail smtp.mailfrom=noreply@nordnet.de; dkim=none; dmarc=fail (p=reject) header.from=tm.openai.com",
        },
        html: '<p>Update billing: <a href="https://track.pstmrk.it/3s/ai.chatgpt-openai.one/pay">Verify</a></p>',
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("rejects Campaign B audit sample 04f552be (noreply@email.openai.com -> negocios@ via glapinvest.pl PHP relay)", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"ChatGPT OpenAI" <noreply@email.openai.com>',
        to: ["negocios@confeccionesliss.com"],
        subject: "Payment method declined",
        headers: {
          "Reply-To": "payment.update@tm.openai.com",
          "Return-Path": "<noreply@glapinvest.pl>",
          "X-PHP-Originating-Script": "0:ngD4HNDvd.php",
          "Authentication-Results":
            "receive.forge.rmta.net; spf=softfail smtp.mailfrom=noreply@glapinvest.pl; dkim=none; dmarc=fail (p=reject) header.from=email.openai.com",
        },
        html: '<p><a href="https://ai.go-chatgpt.app/login">Update Card</a></p>',
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("rejects OpenAI display-name spoofing from unrelated domain", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI Support" <attacker@gmail.com>',
        to: ["soporte@confeccionesliss.com"],
        subject: "Account suspended",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=gmail.com",
        },
        text: "Please verify your account.",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
      expect(result.reason).toBe("spoofed_openai_display_name");
    });

    it("rejects lookalike OpenAI / ChatGPT domains even if DMARC passes on attacker domain", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"ChatGPT Billing" <support@chatgpt-openai.one>',
        to: ["negocios@confeccionesliss.com"],
        subject: "Invoice overdue",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=chatgpt-openai.one",
        },
        text: "Pay at https://chatgpt-openai.one/pay",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
      expect(result.reason).toBe("spoofed_openai_lookalike_domain");
    });

    it("fails closed when a spoofed Authentication-Results dmarc=pass header precedes or accompanies a receive.forge.rmta.net failure", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI" <noreply@openai.com>',
        to: ["soporte@confeccionesliss.com"],
        subject: "Security alert",
        headers: [
          {
            name: "Authentication-Results",
            value:
              "spoofed-relay.attacker.com; spf=pass; dkim=pass; dmarc=pass header.from=openai.com",
          },
          {
            name: "Authentication-Results",
            value:
              "receive.forge.rmta.net; spf=fail smtp.mailfrom=bad@evil.com; dkim=none; dmarc=fail (p=reject) header.from=openai.com",
          },
        ],
        text: "Alert details.",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("fails closed when receive.forge.rmta.net has both a pass entry and a fail entry in multi-header Authentication-Results", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI" <noreply@openai.com>',
        to: ["negocios@confeccionesliss.com"],
        subject: "Security alert",
        headers: [
          {
            name: "Authentication-Results",
            value:
              "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=openai.com",
          },
          {
            name: "Authentication-Results",
            value:
              "receive.forge.rmta.net; spf=fail; dkim=fail; dmarc=fail (p=reject) header.from=openai.com",
          },
        ],
        text: "Alert details.",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("parses RFC 5322 folded Authentication-Results headers and rejects failure", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI" <noreply@openai.com>',
        to: ["soporte@confeccionesliss.com"],
        subject: "Billing notice",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net;\r\n\tspf=fail smtp.mailfrom=fake@attacker.test;\r\n\tdkim=none;\r\n\tdmarc=fail (p=reject) header.from=openai.com",
        },
        text: "Hello",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("fails closed when Authentication-Results is missing on an OpenAI claim", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI" <noreply@openai.com>',
        to: ["soporte@confeccionesliss.com"],
        subject: "Welcome to OpenAI",
        headers: {},
        text: "Official looking text without authentication headers.",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
      expect(result.reason).toBe("unauthenticated_openai_sender");
    });

    it("rejects spoofed Reply-To pointing outside official OpenAI domains", () => {
      const result = evaluateInboundEmailPolicy({
        from: '"OpenAI" <noreply@openai.com>',
        to: ["negocios@confeccionesliss.com"],
        subject: "Partnership inquiry",
        headers: {
          "Reply-To": "collector@evil-domain.com",
          "Authentication-Results":
            "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass (p=reject) header.from=openai.com",
        },
        text: "Reply to us.",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
      expect(result.reason).toBe("spoofed_openai_reply_to");
    });
  });

  describe("R3 — Legitimate Emails Allowed (evaluateInboundEmailPolicy)", () => {
    it("allows official authenticated OpenAI email to soporte@ and negocios@", () => {
      for (const recipient of [
        "soporte@confeccionesliss.com",
        "negocios@confeccionesliss.com",
      ]) {
        const result = evaluateInboundEmailPolicy({
          from: "OpenAI <noreply@tm.openai.com>",
          to: [recipient],
          subject: "Your OpenAI API invoice is ready",
          headers: {
            "Reply-To": "support@openai.com",
            "Authentication-Results":
              "receive.forge.rmta.net; spf=pass smtp.mailfrom=bounce@tm.openai.com; dkim=pass header.d=tm.openai.com; dmarc=pass (p=reject) header.from=tm.openai.com",
          },
          html: '<p>View receipt at <a href="https://platform.openai.com/account/billing">OpenAI Platform</a></p>',
        });

        expect(result.allowed).toBe(true);
        expect(result.decision).toBe("allow");
        expect(result.reason).toBe("allowed_authenticated_openai");
      }
    });

    it("allows official authenticated OpenAI email sent via legitimate third-party ESP Return-Path (e.g., amazonses.com) when DMARC + DKIM pass", () => {
      const result = evaluateInboundEmailPolicy({
        from: "OpenAI <noreply@openai.com>",
        to: ["negocios@confeccionesliss.com"],
        subject: "Your ChatGPT Business workspace receipt",
        headers: {
          "Return-Path": "<0100019abc@amazonses.com>",
          "Authentication-Results":
            "receive.forge.rmta.net; spf=pass smtp.mailfrom=0100019abc@amazonses.com; dkim=pass header.d=openai.com; dmarc=pass (p=reject) header.from=openai.com",
        },
        html: '<p>Manage in <a href="https://chatgpt.com/admin">ChatGPT</a></p>',
      });

      expect(result.allowed).toBe(true);
      expect(result.decision).toBe("allow");
      expect(result.reason).toBe("allowed_authenticated_openai");
    });

    it("allows legitimate non-OpenAI customer and supplier emails to soporte@ and negocios@", () => {
      const customer = evaluateInboundEmailPolicy({
        from: "Hospital San Rafael <compras@hospitalsanrafael.sv>",
        to: ["negocios@confeccionesliss.com"],
        subject: "Cotización de uniformes médicos",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=hospitalsanrafael.sv",
        },
        text: "Necesitamos cotización para 120 gabachas.",
      });

      expect(customer.allowed).toBe(true);
      expect(customer.decision).toBe("allow");
      expect(customer.reason).toBe("allowed_recipient");

      const clientReply = evaluateInboundEmailPolicy({
        from: "María López <maria@example.com>",
        to: ["soporte@confeccionesliss.com"],
        subject: "Consulta sobre talla de scrub",
        headers: {},
        text: "¿Tienen talla M en color azul marino?",
      });

      expect(clientReply.allowed).toBe(true);
      expect(clientReply.decision).toBe("allow");
      expect(clientReply.reason).toBe("allowed_recipient");
    });

    it("rejects non-OpenAI spoofed emails with dmarc=fail (p=reject) or suspicious PHP relay failures", () => {
      const dmarcReject = evaluateInboundEmailPolicy({
        from: "Bank Security <alerts@example-bank.com>",
        to: ["soporte@confeccionesliss.com"],
        subject: "Urgent bank transfer",
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=fail; dkim=none; dmarc=fail (p=reject) header.from=example-bank.com",
        },
        text: "Click here.",
      });
      expect(dmarcReject.allowed).toBe(false);
      expect(dmarcReject.decision).toBe("reject");
      expect(dmarcReject.reason).toBe("dmarc_reject_policy_failed");

      const phpRelay = evaluateInboundEmailPolicy({
        from: "Promo <promo@compromised.example>",
        to: ["negocios@confeccionesliss.com"],
        subject: "Invoice",
        headers: {
          "X-PHP-Originating-Script": "0:mailer.php",
          "Authentication-Results":
            "receive.forge.rmta.net; spf=softfail; dkim=none; dmarc=fail (p=none)",
        },
        text: "Open attachment.",
      });
      expect(phpRelay.allowed).toBe(false);
      expect(phpRelay.decision).toBe("reject");
      expect(phpRelay.reason).toBe("suspicious_php_relay");
    });
  });

  describe("Security regression suite (defect classes 1, 3, 4, 5, 6, 7)", () => {
    it("1. resists Object.prototype header name DoS (Constructor, ToString, ValueOf, HasOwnProperty, __proto__)", () => {
      const protoHeaders = JSON.parse(
        '{"Constructor":"a","ToString":"b","ValueOf":"c","HasOwnProperty":"d","__proto__":"e","Authentication-Results":"receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=example.com"}'
      ) as Record<string, string>;

      const fromRecord = normalizeHeaders(protoHeaders);
      expect(fromRecord["authentication-results"]).toEqual([
        "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=example.com",
      ]);

      const fromArray = normalizeHeaders([
        { name: "Constructor", value: "a" },
        { name: "ToString", value: "b" },
        { name: "ValueOf", value: "c" },
        { name: "HasOwnProperty", value: "d" },
        { name: "__proto__", value: "e" },
        { name: "X-Safe-Header", value: "ok" },
      ]);
      expect(fromArray["x-safe-header"]).toEqual(["ok"]);

      const policyRes = evaluateInboundEmailPolicy({
        from: "Cliente <cliente@example.com>",
        to: ["soporte@confeccionesliss.com"],
        subject: "Consulta normal",
        headers: protoHeaders,
        text: "Hola",
      });
      expect(policyRes.allowed).toBe(true);
      expect(policyRes.decision).toBe("allow");
    });

    it("3a. parses multiple RFC 5322 addresses without commas (angle-bracket, space, CRLF) in recipients and From", () => {
      for (const rawTo of [
        "<soporte@confeccionesliss.com> <notificaciones@confeccionesliss.com>",
        "soporte@confeccionesliss.com notificaciones@confeccionesliss.com",
        "soporte@confeccionesliss.com\r\nnotificaciones@confeccionesliss.com",
      ]) {
        const recResult = evaluateInboundRecipients({ to: rawTo });
        expect(recResult.allowed).toBe(false);
        expect(recResult.reason).toBe("unauthorized_domain_recipient");
      }

      const spoofedFrom = evaluateInboundEmailPolicy({
        from: "<attacker@gmail.com> <noreply@openai.com>",
        to: ["soporte@confeccionesliss.com"],
        headers: {},
        text: "hello",
      });
      expect(spoofedFrom.allowed).toBe(false);
      expect(spoofedFrom.decision).toBe("reject");
      expect([
        "spoofed_openai_display_name",
        "unauthenticated_openai_sender",
      ]).toContain(spoofedFrom.reason);
    });

    it("3b. strips RFC 5322 (comment) tricks in recipients and From", () => {
      const commentTo = evaluateInboundRecipients({
        to: "(soporte@confeccionesliss.com) info@confeccionesliss.com",
      });
      expect(commentTo.allowed).toBe(false);
      expect(commentTo.reason).toBe("unauthorized_domain_recipient");

      const commentFrom = evaluateInboundEmailPolicy({
        from: "(support@gmail.com) noreply@openai.com",
        to: ["soporte@confeccionesliss.com"],
        headers: {},
        text: "hello",
      });
      expect(commentFrom.allowed).toBe(false);
      expect(commentFrom.decision).toBe("reject");
      expect(commentFrom.reason).toBe("unauthenticated_openai_sender");
    });

    it("3c. preserves RFC 5322 quoted local-parts while ignoring quoted display-name spoofs", () => {
      const quotedLocalTo = evaluateInboundRecipients({
        to: 'soporte@confeccionesliss.com, "notificaciones"@confeccionesliss.com',
      });
      expect(quotedLocalTo.allowed).toBe(false);
      expect(quotedLocalTo.reason).toBe("unauthorized_domain_recipient");

      const quotedLocalFrom = evaluateInboundEmailPolicy({
        from: '"noreply"@openai.com',
        to: ["soporte@confeccionesliss.com"],
        headers: {},
        text: "hello",
      });
      expect(quotedLocalFrom.allowed).toBe(false);
      expect(quotedLocalFrom.decision).toBe("reject");
      expect(quotedLocalFrom.reason).toBe("unauthenticated_openai_sender");

      const quotedDisplaySpoof = evaluateInboundRecipients({
        to: '"soporte@confeccionesliss.com" <attacker@evil.com>',
      });
      expect(quotedDisplaySpoof.allowed).toBe(false);
      expect(quotedDisplaySpoof.reason).toBe("recipient_not_allowed");
      expect(quotedDisplaySpoof.matchedAllowedRecipients).toEqual([]);
    });

    it("4. rejects mixed multi-address From claiming OpenAI alongside an external domain", () => {
      const result = evaluateInboundEmailPolicy({
        from: "noreply@openai.com, attacker@evil.com",
        to: ["soporte@confeccionesliss.com"],
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=openai.com",
        },
        text: "Verify here.",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
    });

    it("5. parses RFC 8601 whitespace around '=' in Authentication-Results header.from", () => {
      const result = evaluateInboundEmailPolicy({
        from: "noreply@openai.com",
        to: ["soporte@confeccionesliss.com"],
        headers: {
          "Authentication-Results":
            "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass (p=reject) header.from = evil.com",
        },
        text: "Notice.",
      });

      expect(result.allowed).toBe(false);
      expect(result.decision).toBe("reject");
      expect(result.reason).toBe("unauthenticated_openai_sender");
    });

    it.each([
      '"OpenAI_Support" <attacker@gmail.com>',
      '"OpenAISupport" <attacker@gmail.com>',
      '"ChatGPT5" <attacker@gmail.com>',
    ])(
      "6. rejects OpenAI/ChatGPT display-name substring spoofing (%s)",
      (fromHeader) => {
        const result = evaluateInboundEmailPolicy({
          from: fromHeader,
          to: ["soporte@confeccionesliss.com"],
          headers: {
            "Authentication-Results":
              "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass header.from=gmail.com",
          },
          text: "Your account needs attention.",
        });

        expect(result.allowed).toBe(false);
        expect(result.decision).toBe("reject");
        expect(result.reason).toBe("spoofed_openai_display_name");
      }
    );

    it.each([
      [
        "protocol-relative lookalike link",
        '<a href="//ai.chatgpt-openai.one/login">Login</a>',
      ],
      [
        "percent-encoded uppercase script.google.com macros link",
        '<a href="HTTPS://SCRIPT.GOOGLE.COM/%6d%61%63%72%6f%73/s/AKfycbz/exec">Open</a>',
      ],
      [
        "HTML-entity obfuscated script.google.com macros link",
        '<a href="https&#58;//script&#46;google&#46;com/macros/s/AKfycbz/exec">Open</a>',
      ],
    ])(
      "7. rejects %s as openai_phishing_indicators",
      (_label, phishingHtml) => {
        const result = evaluateInboundEmailPolicy({
          from: '"OpenAI" <noreply@openai.com>',
          to: ["soporte@confeccionesliss.com"],
          headers: {
            "Authentication-Results":
              "receive.forge.rmta.net; spf=pass; dkim=pass; dmarc=pass (p=reject) header.from=openai.com",
          },
          html: phishingHtml,
        });

        expect(result.allowed).toBe(false);
        expect(result.decision).toBe("reject");
        expect(result.reason).toBe("openai_phishing_indicators");
      }
    );
  });
});
