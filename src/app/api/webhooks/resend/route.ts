import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/env";
import {
  evaluateInboundEmailPolicy,
  normalizeHeaders,
  verifyResendWebhookSignature,
  type HeaderInput,
} from "@/lib/resendInboundSecurity";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
} as const;

const MAX_BODY_BYTES = 262_144; // 256 KB
const EMAIL_ID_REGEX = /^[A-Za-z0-9_-]{1,128}$/;
const RESEND_RECEIVING_TIMEOUT_MS = 5000;
const FORBIDDEN_HEADER_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);

function nonEmptyString(value?: string | null): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim().length > 0 ? value : undefined;
}

const stringOrArrayNullish = z
  .union([z.string(), z.array(z.string())])
  .nullish();

const headerArraySchema = z.array(
  z.object({
    name: z.string(),
    value: z.string(),
  })
);

const headerRecordSchema = z.record(z.string(), z.unknown());

const headersNullishSchema = z
  .union([headerRecordSchema, headerArraySchema])
  .nullish();

const webhookEnvelopeSchema = z.object({
  type: z.string().min(1),
  created_at: z.string().optional(),
  data: z.record(z.string(), z.unknown()),
});

const emailReceivedDataSchema = z
  .object({
    email_id: z.string().optional(),
    from: z.string().nullish(),
    to: stringOrArrayNullish,
    cc: stringOrArrayNullish,
    bcc: stringOrArrayNullish,
    delivered_to: stringOrArrayNullish,
    reply_to: stringOrArrayNullish,
    return_path: z.string().nullish(),
    sender: z.string().nullish(),
    subject: z.string().nullish(),
    html: z.string().nullish(),
    text: z.string().nullish(),
    headers: headersNullishSchema,
  })
  .passthrough();

const receivingApiEmailSchema = z
  .object({
    from: z.string().nullish(),
    to: stringOrArrayNullish,
    cc: stringOrArrayNullish,
    bcc: stringOrArrayNullish,
    delivered_to: stringOrArrayNullish,
    reply_to: stringOrArrayNullish,
    return_path: z.string().nullish(),
    sender: z.string().nullish(),
    subject: z.string().nullish(),
    html: z.string().nullish(),
    text: z.string().nullish(),
    headers: headersNullishSchema,
  })
  .passthrough();

type HydratedEmailData = z.infer<typeof receivingApiEmailSchema>;

function coerceHeaderInput(raw: unknown): HeaderInput {
  if (!raw || typeof raw !== "object") return undefined;
  if (Array.isArray(raw)) {
    const parsed = headerArraySchema.safeParse(raw);
    return parsed.success ? parsed.data : undefined;
  }
  const cleanRecord = Object.create(null) as Record<
    string,
    string | string[] | undefined
  >;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const normalizedKey = k.trim().toLowerCase();
    if (!normalizedKey || FORBIDDEN_HEADER_KEYS.has(normalizedKey)) continue;
    if (typeof v === "string") {
      cleanRecord[k] = v;
    } else if (
      Array.isArray(v) &&
      v.every((item): item is string => typeof item === "string")
    ) {
      cleanRecord[k] = v;
    }
  }
  return cleanRecord;
}

function mergeNormalizedHeaders(
  primary: Record<string, string[]>,
  secondary: Record<string, string[]>
): Record<string, string[]> {
  const merged = Object.create(null) as Record<string, string[]>;
  for (const [key, values] of Object.entries(primary)) {
    const normalizedKey = key.trim().toLowerCase();
    if (!normalizedKey || FORBIDDEN_HEADER_KEYS.has(normalizedKey)) continue;
    merged[normalizedKey] = [...values];
  }
  for (const [key, values] of Object.entries(secondary)) {
    const normalizedKey = key.trim().toLowerCase();
    if (!normalizedKey || FORBIDDEN_HEADER_KEYS.has(normalizedKey)) continue;
    if (!Object.hasOwn(merged, normalizedKey)) {
      merged[normalizedKey] = [...values];
      continue;
    }
    const existing = new Set(merged[normalizedKey]);
    for (const val of values) {
      if (!existing.has(val)) {
        existing.add(val);
        merged[normalizedKey].push(val);
      }
    }
  }
  return merged;
}

function mergeAddressLists(
  primary?: string | string[] | null,
  secondary?: string | string[] | null
): string[] | undefined {
  const combined: string[] = [];
  const seen = new Set<string>();

  for (const source of [primary, secondary]) {
    if (!source) continue;
    const list = Array.isArray(source) ? source : [source];
    for (const item of list) {
      const trimmed = item.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      combined.push(trimmed);
    }
  }

  return combined.length > 0 ? combined : undefined;
}

async function fetchHydratedReceivingEmail(
  emailId: string,
  apiKey: string
): Promise<HydratedEmailData | null> {
  try {
    const response = await fetch(
      `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(RESEND_RECEIVING_TIMEOUT_MS),
      }
    );

    if (!response.ok) {
      console.warn(
        "[api/webhooks/resend] Receiving API lookup returned non-OK",
        {
          emailId,
          status: response.status,
        }
      );
      return null;
    }

    const rawJson: unknown = await response.json();
    const candidate =
      rawJson &&
      typeof rawJson === "object" &&
      "data" in rawJson &&
      rawJson.data &&
      typeof rawJson.data === "object" &&
      !Array.isArray(rawJson.data)
        ? rawJson.data
        : rawJson;

    const parsed = receivingApiEmailSchema.safeParse(candidate);
    if (!parsed.success) {
      console.warn(
        "[api/webhooks/resend] Receiving API payload invalid shape",
        {
          emailId,
        }
      );
      return null;
    }

    return parsed.data;
  } catch (error) {
    console.warn("[api/webhooks/resend] Receiving API lookup failed", {
      emailId,
      error: error instanceof Error ? error.name : "unknown_error",
    });
    return null;
  }
}

export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed" },
    {
      status: 405,
      headers: {
        ...NO_STORE_HEADERS,
        Allow: "POST",
      },
    }
  );
}

export async function POST(request: NextRequest) {
  const webhookSecret = env.RESEND_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { ok: false, error: "Webhook verification not configured" },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isFinite(contentLength) || contentLength < 0) {
      return NextResponse.json(
        { ok: false, error: "Invalid request payload" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Payload too large" },
        { status: 413, headers: NO_STORE_HEADERS }
      );
    }
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook payload" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Payload too large" },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  const signatureCheck = verifyResendWebhookSignature({
    rawBody,
    headers: request.headers,
    secret: webhookSecret,
  });

  if (!signatureCheck.ok) {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook signature" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let jsonPayload: unknown;
  try {
    jsonPayload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook payload" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const envelope = webhookEnvelopeSchema.safeParse(jsonPayload);
  if (!envelope.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook payload" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (envelope.data.type !== "email.received") {
    return NextResponse.json(
      { ok: true, ignored: true, type: envelope.data.type },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  const emailParsed = emailReceivedDataSchema.safeParse(envelope.data.data);
  if (!emailParsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook payload" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const emailData = emailParsed.data;
  const emailId = emailData.email_id?.trim();
  const webhookHeaders = normalizeHeaders(coerceHeaderInput(emailData.headers));

  const missingOrIncompleteHeaders =
    Object.keys(webhookHeaders).length === 0 ||
    (webhookHeaders["authentication-results"]?.length ?? 0) === 0;
  const missingBody =
    !nonEmptyString(emailData.html) && !nonEmptyString(emailData.text);

  const receivingApiKey =
    env.RESEND_RECEIVING_API_KEY?.trim() || env.RESEND_API_KEY?.trim();

  let hydrated: HydratedEmailData | null = null;
  if (
    emailId &&
    EMAIL_ID_REGEX.test(emailId) &&
    receivingApiKey &&
    (missingOrIncompleteHeaders || missingBody)
  ) {
    hydrated = await fetchHydratedReceivingEmail(emailId, receivingApiKey);
  }

  const hydratedHeaders = hydrated
    ? normalizeHeaders(coerceHeaderInput(hydrated.headers))
    : {};
  const mergedHeaders = mergeNormalizedHeaders(webhookHeaders, hydratedHeaders);

  const policyResult = evaluateInboundEmailPolicy({
    from:
      nonEmptyString(emailData.from) ?? nonEmptyString(hydrated?.from) ?? null,
    to: mergeAddressLists(emailData.to, hydrated?.to),
    cc: mergeAddressLists(emailData.cc, hydrated?.cc),
    bcc: mergeAddressLists(emailData.bcc, hydrated?.bcc),
    deliveredTo: mergeAddressLists(
      emailData.delivered_to,
      hydrated?.delivered_to
    ),
    replyTo: mergeAddressLists(emailData.reply_to, hydrated?.reply_to),
    returnPath:
      nonEmptyString(emailData.return_path) ??
      nonEmptyString(hydrated?.return_path) ??
      null,
    sender:
      nonEmptyString(emailData.sender) ??
      nonEmptyString(hydrated?.sender) ??
      null,
    subject:
      nonEmptyString(emailData.subject) ??
      nonEmptyString(hydrated?.subject) ??
      null,
    html:
      nonEmptyString(emailData.html) ?? nonEmptyString(hydrated?.html) ?? null,
    text:
      nonEmptyString(emailData.text) ?? nonEmptyString(hydrated?.text) ?? null,
    headers: mergedHeaders,
  });

  if (!policyResult.allowed) {
    console.warn("[api/webhooks/resend] Inbound email rejected", {
      emailId: emailId ?? null,
      reason: policyResult.reason,
      reasons: policyResult.reasons,
    });

    return NextResponse.json(
      {
        ok: true,
        allowed: false,
        blocked: true,
        decision: "reject",
        reason: policyResult.reason,
        reasons: policyResult.reasons,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      allowed: true,
      blocked: false,
      decision: "allow",
      reason: policyResult.reason,
      recipients: policyResult.matchedAllowedRecipients,
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
