import crypto from "node:crypto";
import { z } from "zod";

export const ALLOWED_INBOUND_RECIPIENTS = new Set<string>([
  "negocios@confeccionesliss.com",
  "soporte@confeccionesliss.com",
]);

const OFFICIAL_DOMAIN = "confeccionesliss.com";
const MAX_WEBHOOK_TIMESTAMP_SKEW_SECONDS = 300;
const RESEND_AUTHSERV_ID = "receive.forge.rmta.net";
const FORBIDDEN_HEADER_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);

export type HeaderInput =
  | Record<string, string | string[] | undefined>
  | Array<{ name: string; value: string }>
  | null
  | undefined;

export interface VerifyWebhookSignatureParams {
  rawBody: string;
  headers: Headers | Record<string, string | string[] | undefined>;
  secret: string | undefined;
  nowMs?: number;
}

export interface VerifyWebhookSignatureResult {
  ok: boolean;
  reason?:
    | "missing_webhook_secret"
    | "missing_signature_headers"
    | "invalid_timestamp"
    | "expired_timestamp"
    | "invalid_webhook_secret"
    | "invalid_signature";
}

export interface EvaluateInboundRecipientsInput {
  to?: string | string[] | null;
  cc?: string | string[] | null;
  bcc?: string | string[] | null;
  deliveredTo?: string | string[] | null;
  headers?: HeaderInput;
}

export type RecipientRejectionReason =
  | "no_recipients"
  | "recipient_not_allowed"
  | "unauthorized_domain_recipient";

export interface RecipientEvaluationResult {
  allowed: boolean;
  reason?: RecipientRejectionReason;
  matchedAllowedRecipients: string[];
  rejectedRecipients: string[];
  allRecipients: string[];
}

export interface AuthenticationResultsEntry {
  authservId: string;
  raw: string;
  spf?: string;
  dkim?: string;
  dmarc?: string;
  dmarcPolicy?: "reject" | "quarantine" | "none";
  headerFrom?: string;
  smtpMailFrom?: string;
}

export interface ParsedAuthenticationResults {
  entries: AuthenticationResultsEntry[];
  resendEntries: AuthenticationResultsEntry[];
  hasResendEntry: boolean;
  spf: string | null;
  dkim: string | null;
  dmarc: string | null;
  dmarcPolicy: "reject" | "quarantine" | "none" | null;
  headerFrom: string | null;
  smtpMailFrom: string | null;
  anyResendFailure: boolean;
  anyDmarcRejectFailure: boolean;
}

export interface InboundEmailInput {
  from?: string | null;
  to?: string | string[] | null;
  cc?: string | string[] | null;
  bcc?: string | string[] | null;
  deliveredTo?: string | string[] | null;
  replyTo?: string | string[] | null;
  returnPath?: string | null;
  sender?: string | null;
  subject?: string | null;
  text?: string | null;
  html?: string | null;
  headers?: HeaderInput;
}

export type InboundPolicyReason =
  | RecipientRejectionReason
  | "spoofed_openai_lookalike_domain"
  | "spoofed_openai_display_name"
  | "openai_phishing_indicators"
  | "unauthenticated_openai_sender"
  | "spoofed_openai_reply_to"
  | "spoofed_openai_return_path"
  | "dmarc_reject_policy_failed"
  | "suspicious_php_relay"
  | "allowed_authenticated_openai"
  | "allowed_recipient";

export interface InboundPolicyResult {
  decision: "allow" | "reject";
  allowed: boolean;
  reason: InboundPolicyReason;
  reasons: InboundPolicyReason[];
  matchedAllowedRecipients: string[];
  rejectedRecipients: string[];
}

interface ParsedMailbox {
  address: string;
  domain: string;
  displayName: string;
}

const headerArraySchema = z.array(
  z.object({
    name: z.string(),
    value: z.string(),
  })
);

function unfoldHeaderValue(value: string): string {
  return value.replace(/\r?\n[\t ]+/g, " ").trim();
}

function getHeaderCaseInsensitive(
  headers: Headers | Record<string, string | string[] | undefined>,
  name: string
): string | undefined {
  const target = name.toLowerCase();
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    const val = headers.get(target);
    return val !== null ? val.trim() : undefined;
  }

  for (const [key, rawValue] of Object.entries(headers)) {
    if (key.toLowerCase() !== target || rawValue === undefined) continue;
    if (Array.isArray(rawValue)) {
      const joined = rawValue
        .map((v) => v.trim())
        .filter(Boolean)
        .join(", ");
      return joined || undefined;
    }
    const trimmed = rawValue.trim();
    return trimmed || undefined;
  }
  return undefined;
}

export function normalizeHeaders(
  headers: HeaderInput
): Record<string, string[]> {
  const normalized = Object.create(null) as Record<string, string[]>;
  if (!headers) return normalized;

  const append = (rawName: string, rawVal: string) => {
    const key = rawName.trim().toLowerCase();
    if (!key || FORBIDDEN_HEADER_KEYS.has(key)) return;
    const unfolded = unfoldHeaderValue(rawVal);
    if (!unfolded) return;
    if (!Object.hasOwn(normalized, key)) {
      normalized[key] = [];
    }
    normalized[key].push(unfolded);
  };

  if (Array.isArray(headers)) {
    const parsed = headerArraySchema.safeParse(headers);
    if (!parsed.success) return normalized;
    for (const entry of parsed.data) {
      append(entry.name, entry.value);
    }
    return normalized;
  }

  for (const [rawName, rawValue] of Object.entries(headers)) {
    if (rawValue === undefined) continue;
    if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (typeof item === "string") {
          append(rawName, item);
        }
      }
    } else if (typeof rawValue === "string") {
      append(rawName, rawValue);
    }
  }

  return normalized;
}

export function verifyResendWebhookSignature(
  params: VerifyWebhookSignatureParams
): VerifyWebhookSignatureResult {
  const trimmedSecret = params.secret?.trim();
  if (!trimmedSecret) {
    return { ok: false, reason: "missing_webhook_secret" };
  }

  const svixId = getHeaderCaseInsensitive(params.headers, "svix-id");
  const svixTimestamp = getHeaderCaseInsensitive(
    params.headers,
    "svix-timestamp"
  );
  const svixSignature = getHeaderCaseInsensitive(
    params.headers,
    "svix-signature"
  );

  if (!svixId || !svixTimestamp || !svixSignature) {
    return { ok: false, reason: "missing_signature_headers" };
  }

  if (!/^\d+$/.test(svixTimestamp)) {
    return { ok: false, reason: "invalid_timestamp" };
  }

  const timestampSeconds = Number.parseInt(svixTimestamp, 10);
  if (!Number.isSafeInteger(timestampSeconds)) {
    return { ok: false, reason: "invalid_timestamp" };
  }

  const nowSeconds = Math.floor((params.nowMs ?? Date.now()) / 1000);
  if (
    Math.abs(nowSeconds - timestampSeconds) > MAX_WEBHOOK_TIMESTAMP_SKEW_SECONDS
  ) {
    return { ok: false, reason: "expired_timestamp" };
  }

  const rawSecret = trimmedSecret.startsWith("whsec_")
    ? trimmedSecret.slice("whsec_".length)
    : trimmedSecret;

  if (!rawSecret || !/^[A-Za-z0-9+/]+={0,2}$/.test(rawSecret)) {
    return { ok: false, reason: "invalid_webhook_secret" };
  }

  const key = Buffer.from(rawSecret, "base64");
  if (key.length === 0) {
    return { ok: false, reason: "invalid_webhook_secret" };
  }

  const signedContent = `${svixId}.${svixTimestamp}.${params.rawBody}`;
  const expectedDigest = crypto
    .createHmac("sha256", key)
    .update(signedContent, "utf8")
    .digest();

  const signatureTokens = svixSignature.trim().split(/\s+/);
  for (const token of signatureTokens) {
    if (!token.startsWith("v1,")) continue;
    const candidateBase64 = token.slice(3);
    if (!candidateBase64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(candidateBase64)) {
      continue;
    }
    const candidateDigest = Buffer.from(candidateBase64, "base64");
    if (
      candidateDigest.length === expectedDigest.length &&
      crypto.timingSafeEqual(candidateDigest, expectedDigest)
    ) {
      return { ok: true };
    }
  }

  return { ok: false, reason: "invalid_signature" };
}

function stripRfc5322Comments(raw: string): string {
  let result = "";
  let inQuotes = false;
  let quoteEscaped = false;
  let commentDepth = 0;
  let commentEscaped = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (commentDepth > 0) {
      if (commentEscaped) {
        commentEscaped = false;
        continue;
      }
      if (ch === "\\") {
        commentEscaped = true;
        continue;
      }
      if (ch === "(") {
        commentDepth += 1;
      } else if (ch === ")") {
        commentDepth -= 1;
      }
      continue;
    }

    if (inQuotes) {
      result += ch;
      if (quoteEscaped) {
        quoteEscaped = false;
      } else if (ch === "\\") {
        quoteEscaped = true;
      } else if (ch === '"') {
        inQuotes = false;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      result += ch;
    } else if (ch === "(") {
      commentDepth = 1;
      result += " ";
    } else {
      result += ch;
    }
  }

  return result;
}

function splitAddressList(raw: string): string[] {
  const withoutComments = stripRfc5322Comments(raw);
  const parts: string[] = [];
  let current = "";
  let inQuotes = false;
  let escaped = false;
  let angleDepth = 0;

  for (let i = 0; i < withoutComments.length; i += 1) {
    const ch = withoutComments[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && inQuotes) {
      current += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
      continue;
    }
    if (!inQuotes) {
      if (ch === "<") {
        angleDepth += 1;
      } else if (ch === ">" && angleDepth > 0) {
        angleDepth -= 1;
      } else if (ch === "," && angleDepth === 0) {
        const trimmed = current.trim();
        if (trimmed) parts.push(trimmed);
        current = "";
        continue;
      }
    }
    current += ch;
  }

  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function normalizeEmailAddress(candidate: string): string | null {
  const trimmed = candidate.trim().replace(/\.+$/, "");
  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === trimmed.length - 1) return null;
  const rawLocal = trimmed.slice(0, atIndex).trim();
  const domain = trimmed
    .slice(atIndex + 1)
    .trim()
    .toLowerCase();
  if (!domain || !domain.includes(".")) return null;
  if (/[\s<>(),;:"']/.test(domain)) {
    return null;
  }

  let local: string;
  if (
    rawLocal.startsWith('"') &&
    rawLocal.endsWith('"') &&
    rawLocal.length >= 2
  ) {
    local = rawLocal.slice(1, -1).replace(/\\(.)/g, "$1").trim().toLowerCase();
    if (!local || /[\r\n\0]/.test(local)) return null;
  } else {
    local = rawLocal.toLowerCase();
    if (!local || /[\s<>(),;:"']/.test(local)) {
      return null;
    }
  }

  return `${local}@${domain}`;
}

function cleanDisplayName(raw: string): string {
  return raw
    .trim()
    .replace(/^"(.*)"$/, "$1")
    .replace(/\\(.)/g, "$1")
    .trim();
}

function findClosingQuote(input: string, openIdx: number): number {
  let escaped = false;
  for (let i = openIdx + 1; i < input.length; i += 1) {
    const ch = input[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      return i;
    }
  }
  return -1;
}

function findClosingAngle(input: string, openIdx: number): number {
  let inQuotes = false;
  let escaped = false;
  for (let i = openIdx + 1; i < input.length; i += 1) {
    const ch = input[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\" && inQuotes) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes && ch === ">") {
      return i;
    }
  }
  return -1;
}

function parseSegmentMailboxes(segment: string): ParsedMailbox[] {
  const results: ParsedMailbox[] = [];
  let displayBuffer = "";
  let i = 0;

  while (i < segment.length) {
    const ch = segment[i];

    if (ch === "<") {
      const closeIdx = findClosingAngle(segment, i);
      if (closeIdx !== -1) {
        const inside = segment.slice(i + 1, closeIdx).trim();
        const address = normalizeEmailAddress(inside);
        if (address) {
          const domain = address.slice(address.lastIndexOf("@") + 1);
          results.push({
            address,
            domain,
            displayName: cleanDisplayName(displayBuffer),
          });
          displayBuffer = "";
          i = closeIdx + 1;
          continue;
        }
        i = closeIdx + 1;
        displayBuffer = "";
        continue;
      }
      displayBuffer += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      const closeIdx = findClosingQuote(segment, i);
      if (closeIdx !== -1) {
        if (segment[closeIdx + 1] === "@") {
          let domainEnd = closeIdx + 2;
          while (
            domainEnd < segment.length &&
            !/[\s<>(),;:"']/.test(segment[domainEnd])
          ) {
            domainEnd += 1;
          }
          const candidate = segment.slice(i, domainEnd);
          const address = normalizeEmailAddress(candidate);
          if (address) {
            const domain = address.slice(address.lastIndexOf("@") + 1);
            results.push({
              address,
              domain,
              displayName: cleanDisplayName(displayBuffer),
            });
            displayBuffer = "";
            i = domainEnd;
            continue;
          }
        }
        displayBuffer += segment.slice(i, closeIdx + 1);
        i = closeIdx + 1;
        continue;
      }
      displayBuffer += ch;
      i += 1;
      continue;
    }

    if (/\s/.test(ch)) {
      displayBuffer += ch;
      i += 1;
      continue;
    }

    let tokenEnd = i;
    while (tokenEnd < segment.length && !/[\s"<>]/.test(segment[tokenEnd])) {
      tokenEnd += 1;
    }
    const token = segment.slice(i, tokenEnd);
    const address = token.includes("@") ? normalizeEmailAddress(token) : null;
    if (address) {
      const domain = address.slice(address.lastIndexOf("@") + 1);
      results.push({
        address,
        domain,
        displayName: cleanDisplayName(displayBuffer),
      });
      displayBuffer = "";
    } else {
      displayBuffer += token;
    }
    i = tokenEnd;
  }

  return results;
}

function extractMailboxes(
  ...inputs: Array<string | string[] | null | undefined>
): ParsedMailbox[] {
  const results: ParsedMailbox[] = [];
  for (const input of inputs) {
    if (!input) continue;
    const values = Array.isArray(input) ? input : [input];
    for (const value of values) {
      if (typeof value !== "string" || !value.trim()) continue;
      for (const segment of splitAddressList(value)) {
        for (const mailbox of parseSegmentMailboxes(segment)) {
          results.push(mailbox);
        }
      }
    }
  }
  return results;
}

function isCorporateDomain(domain: string): boolean {
  return domain === OFFICIAL_DOMAIN || domain.endsWith(`.${OFFICIAL_DOMAIN}`);
}

export function evaluateInboundRecipients(
  input: EvaluateInboundRecipientsInput
): RecipientEvaluationResult {
  const normalizedHeaders = normalizeHeaders(input.headers);
  const mailboxes = extractMailboxes(
    input.to,
    input.cc,
    input.bcc,
    input.deliveredTo,
    normalizedHeaders["to"],
    normalizedHeaders["cc"],
    normalizedHeaders["bcc"],
    normalizedHeaders["delivered-to"],
    normalizedHeaders["x-original-to"]
  );

  const uniqueAddresses: string[] = [];
  const seen = new Set<string>();
  for (const mailbox of mailboxes) {
    if (!seen.has(mailbox.address)) {
      seen.add(mailbox.address);
      uniqueAddresses.push(mailbox.address);
    }
  }

  if (uniqueAddresses.length === 0) {
    return {
      allowed: false,
      reason: "no_recipients",
      matchedAllowedRecipients: [],
      rejectedRecipients: [],
      allRecipients: [],
    };
  }

  const matchedAllowedRecipients: string[] = [];
  const unauthorizedCorporateRecipients: string[] = [];
  const externalRecipients: string[] = [];

  for (const addr of uniqueAddresses) {
    if (ALLOWED_INBOUND_RECIPIENTS.has(addr)) {
      matchedAllowedRecipients.push(addr);
      continue;
    }
    const domain = addr.slice(addr.lastIndexOf("@") + 1);
    if (isCorporateDomain(domain)) {
      unauthorizedCorporateRecipients.push(addr);
    } else {
      externalRecipients.push(addr);
    }
  }

  if (unauthorizedCorporateRecipients.length > 0) {
    return {
      allowed: false,
      reason: "unauthorized_domain_recipient",
      matchedAllowedRecipients,
      rejectedRecipients: unauthorizedCorporateRecipients,
      allRecipients: uniqueAddresses,
    };
  }

  if (matchedAllowedRecipients.length === 0) {
    return {
      allowed: false,
      reason: "recipient_not_allowed",
      matchedAllowedRecipients,
      rejectedRecipients: externalRecipients,
      allRecipients: uniqueAddresses,
    };
  }

  return {
    allowed: true,
    matchedAllowedRecipients,
    rejectedRecipients: [],
    allRecipients: uniqueAddresses,
  };
}

function splitOutsideParensAndQuotes(
  input: string,
  delimiter: string
): string[] {
  const parts: string[] = [];
  let current = "";
  let inQuotes = false;
  let escaped = false;
  let parenDepth = 0;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && inQuotes) {
      current += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
      continue;
    }
    if (!inQuotes) {
      if (ch === "(") {
        parenDepth += 1;
      } else if (ch === ")" && parenDepth > 0) {
        parenDepth -= 1;
      } else if (ch === delimiter && parenDepth === 0) {
        const trimmed = current.trim();
        if (trimmed) parts.push(trimmed);
        current = "";
        continue;
      }
    }
    current += ch;
  }

  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function splitCommaJoinedAuthEntries(headerValue: string): string[] {
  const rawChunks = splitOutsideParensAndQuotes(headerValue, ",");
  const entries: string[] = [];
  for (const chunk of rawChunks) {
    if (chunk.includes(";") || entries.length === 0) {
      entries.push(chunk);
    } else {
      entries[entries.length - 1] = `${entries[entries.length - 1]}, ${chunk}`;
    }
  }
  return entries;
}

function mergeAuthOutcome(
  current: string | undefined,
  next: string,
  precedence: readonly string[]
): string {
  if (!current) return next;
  const currentRank = precedence.indexOf(current);
  const nextRank = precedence.indexOf(next);
  if (nextRank !== -1 && (currentRank === -1 || nextRank < currentRank)) {
    return next;
  }
  return current;
}

function parseSingleAuthEntry(rawEntry: string): AuthenticationResultsEntry {
  const clauses = splitOutsideParensAndQuotes(rawEntry, ";");
  const firstClause = clauses[0] ?? "";
  const authservMatch = firstClause.match(/^([^\s(;]+)/);
  const authservId = (authservMatch?.[1] ?? firstClause).trim().toLowerCase();

  const entry: AuthenticationResultsEntry = {
    authservId,
    raw: rawEntry.trim(),
  };

  for (let i = 1; i < clauses.length; i += 1) {
    const clause = clauses[i];
    const spfMatch = clause.match(/\bspf\s*=\s*([a-z0-9_-]+)/i);
    if (spfMatch?.[1]) {
      entry.spf = mergeAuthOutcome(entry.spf, spfMatch[1].toLowerCase(), [
        "fail",
        "softfail",
        "temperror",
        "permerror",
        "neutral",
        "none",
        "pass",
      ]);
    }

    const smtpMailFromMatch = clause.match(
      /\bsmtp\.mailfrom\s*=\s*([^\s;()]+)/i
    );
    if (smtpMailFromMatch?.[1]) {
      entry.smtpMailFrom = smtpMailFromMatch[1]
        .replace(/^[<"]+|[>"]+$/g, "")
        .trim()
        .toLowerCase();
    }

    const dkimMatch = clause.match(/\bdkim\s*=\s*([a-z0-9_-]+)/i);
    if (dkimMatch?.[1]) {
      entry.dkim = mergeAuthOutcome(entry.dkim, dkimMatch[1].toLowerCase(), [
        "fail",
        "temperror",
        "permerror",
        "neutral",
        "none",
        "pass",
      ]);
    }

    const dmarcMatch = clause.match(/\bdmarc\s*=\s*([a-z0-9_-]+)/i);
    if (dmarcMatch?.[1]) {
      entry.dmarc = mergeAuthOutcome(entry.dmarc, dmarcMatch[1].toLowerCase(), [
        "fail",
        "temperror",
        "permerror",
        "bestguesspass",
        "none",
        "pass",
      ]);
      const policyMatch = clause.match(/\bp\s*=\s*(reject|quarantine|none)\b/i);
      if (policyMatch?.[1]) {
        entry.dmarcPolicy = policyMatch[1].toLowerCase() as
          | "reject"
          | "quarantine"
          | "none";
      }
      const headerFromMatch = clause.match(/\bheader\.from\s*=\s*([^\s;()]+)/i);
      if (headerFromMatch?.[1]) {
        const rawFrom = headerFromMatch[1]
          .replace(/^[<"]+|[>"]+$/g, "")
          .trim()
          .toLowerCase();
        const atIdx = rawFrom.lastIndexOf("@");
        entry.headerFrom = atIdx >= 0 ? rawFrom.slice(atIdx + 1) : rawFrom;
      }
    }
  }

  return entry;
}

export function parseAuthenticationResults(
  headers: HeaderInput
): ParsedAuthenticationResults {
  const normalized = normalizeHeaders(headers);
  const rawValues = normalized["authentication-results"] ?? [];
  const entries: AuthenticationResultsEntry[] = [];

  for (const rawValue of rawValues) {
    for (const chunk of splitCommaJoinedAuthEntries(rawValue)) {
      if (chunk.trim()) {
        entries.push(parseSingleAuthEntry(chunk));
      }
    }
  }

  const resendEntries = entries.filter(
    (entry) => entry.authservId === RESEND_AUTHSERV_ID
  );
  const hasResendEntry = resendEntries.length > 0;
  const authoritativeEntries = hasResendEntry ? resendEntries : entries;

  let spf: string | null = null;
  let dkim: string | null = null;
  let dmarc: string | null = null;
  let dmarcPolicy: "reject" | "quarantine" | "none" | null = null;
  let headerFrom: string | null = null;
  let smtpMailFrom: string | null = null;

  for (const entry of authoritativeEntries) {
    if (entry.spf) {
      spf = mergeAuthOutcome(spf ?? undefined, entry.spf, [
        "fail",
        "softfail",
        "temperror",
        "permerror",
        "neutral",
        "none",
        "pass",
      ]);
    }
    if (entry.dkim) {
      dkim = mergeAuthOutcome(dkim ?? undefined, entry.dkim, [
        "fail",
        "temperror",
        "permerror",
        "neutral",
        "none",
        "pass",
      ]);
    }
    if (entry.dmarc) {
      dmarc = mergeAuthOutcome(dmarc ?? undefined, entry.dmarc, [
        "fail",
        "temperror",
        "permerror",
        "bestguesspass",
        "none",
        "pass",
      ]);
    }
    if (entry.dmarcPolicy && !dmarcPolicy) {
      dmarcPolicy = entry.dmarcPolicy;
    }
    if (entry.headerFrom && !headerFrom) {
      headerFrom = entry.headerFrom;
    }
    if (entry.smtpMailFrom && !smtpMailFrom) {
      smtpMailFrom = entry.smtpMailFrom;
    }
  }

  const anyResendFailure = resendEntries.some(
    (entry) =>
      entry.spf === "fail" ||
      entry.spf === "softfail" ||
      entry.dkim === "fail" ||
      entry.dmarc !== "pass"
  );

  const anyDmarcRejectFailure = entries.some(
    (entry) => entry.dmarc === "fail" && entry.dmarcPolicy === "reject"
  );

  return {
    entries,
    resendEntries,
    hasResendEntry,
    spf,
    dkim,
    dmarc,
    dmarcPolicy,
    headerFrom,
    smtpMailFrom,
    anyResendFailure,
    anyDmarcRejectFailure,
  };
}

function isOfficialOpenAiDomain(domain: string): boolean {
  const normalized = domain.trim().toLowerCase();
  return (
    normalized === "openai.com" ||
    normalized.endsWith(".openai.com") ||
    normalized === "chatgpt.com" ||
    normalized.endsWith(".chatgpt.com")
  );
}

function isLookalikeOpenAiDomain(domain: string): boolean {
  const normalized = domain.trim().toLowerCase();
  if (!normalized || isOfficialOpenAiDomain(normalized)) return false;
  return normalized.includes("openai") || normalized.includes("chatgpt");
}

function decodeHtmlEntities(input: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    colon: ":",
    sol: "/",
    period: ".",
    quest: "?",
    equals: "=",
  };

  return input
    .replace(/&#x([0-9a-f]+);/gi, (match, hex: string) => {
      const code = Number.parseInt(hex, 16);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) {
        return match;
      }
      return String.fromCodePoint(code);
    })
    .replace(/&#(\d+);/g, (match, dec: string) => {
      const code = Number.parseInt(dec, 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) {
        return match;
      }
      return String.fromCodePoint(code);
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => {
      const lower = name.toLowerCase();
      return Object.hasOwn(namedEntities, lower) ? namedEntities[lower] : match;
    });
}

function safeDecodePercent(input: string): string {
  let current = input;
  for (let pass = 0; pass < 2; pass += 1) {
    const next = current.replace(/(?:%[0-9a-f]{2})+/gi, (sequence) => {
      try {
        return decodeURIComponent(sequence);
      } catch {
        return sequence;
      }
    });
    if (next === current) break;
    current = next;
  }
  return current;
}

function isPhishingUrlCandidate(rawUrl: string, depth = 0): boolean {
  if (depth > 2) return false;

  const variants = new Set<string>([rawUrl, safeDecodePercent(rawUrl)]);
  for (const variant of variants) {
    const cleaned = variant.trim().replace(/[.,;:!?]+$/, "");
    if (!cleaned) continue;

    if (/(?:https?:)?\/\/script\.google\.com\/macros\//i.test(cleaned)) {
      return true;
    }

    let normalizedUrl = cleaned;
    if (normalizedUrl.startsWith("//")) {
      normalizedUrl = `https:${normalizedUrl}`;
    } else if (!/^https?:\/\//i.test(normalizedUrl)) {
      continue;
    }

    try {
      const parsed = new URL(normalizedUrl);
      const hostname = safeDecodePercent(parsed.hostname).toLowerCase();
      const pathname = safeDecodePercent(parsed.pathname).toLowerCase();

      if (hostname === "script.google.com" && pathname.includes("/macros/")) {
        return true;
      }
      if (
        (hostname.includes("openai") || hostname.includes("chatgpt")) &&
        !isOfficialOpenAiDomain(hostname)
      ) {
        return true;
      }

      for (const paramValue of parsed.searchParams.values()) {
        const decodedParam = safeDecodePercent(paramValue).trim();
        if (
          /^(?:https?:)?\/\//i.test(decodedParam) &&
          isPhishingUrlCandidate(decodedParam, depth + 1)
        ) {
          return true;
        }
      }
    } catch {
      // Ignore malformed non-URL fragments
    }
  }

  return false;
}

function hasOpenAiPhishingIndicators(
  normalizedHeaders: Record<string, string[]>,
  html?: string | null,
  text?: string | null
): boolean {
  if ((normalizedHeaders["x-php-originating-script"]?.length ?? 0) > 0) {
    return true;
  }

  const combinedBody = `${html ?? ""}\n${text ?? ""}`;
  if (!combinedBody.trim()) return false;

  const entityDecoded = decodeHtmlEntities(combinedBody);
  const fullyDecoded = safeDecodePercent(entityDecoded);

  if (
    /(?:https?:\/\/|\/\/)?script\.google\.com\/macros\//i.test(fullyDecoded)
  ) {
    return true;
  }

  const candidates = new Set<string>();
  const attrRegex =
    /(?:href|src|action)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'<>]+))/gi;
  for (const body of [combinedBody, entityDecoded]) {
    for (const match of body.matchAll(attrRegex)) {
      const val = match[1] ?? match[2] ?? match[3];
      if (val) candidates.add(val);
    }
    for (const match of body.matchAll(/https?:\/\/[^\s"'<>()]+/gi)) {
      candidates.add(match[0]);
    }
    for (const match of body.matchAll(
      /(?:^|[\s"'=(<>])(\/\/[a-z0-9.%_-]+(?:\/[^\s"'<>()]*)?)/gi
    )) {
      if (match[1]) candidates.add(match[1]);
    }
  }

  for (const candidate of candidates) {
    if (isPhishingUrlCandidate(candidate)) {
      return true;
    }
  }

  return false;
}

export function evaluateInboundEmailPolicy(
  email: InboundEmailInput
): InboundPolicyResult {
  const normalizedHeaders = normalizeHeaders(email.headers);

  const recipientResult = evaluateInboundRecipients({
    to: email.to,
    cc: email.cc,
    bcc: email.bcc,
    deliveredTo: email.deliveredTo,
    headers: normalizedHeaders,
  });

  if (!recipientResult.allowed) {
    const rejectReason = recipientResult.reason ?? "recipient_not_allowed";
    return {
      decision: "reject",
      allowed: false,
      reason: rejectReason,
      reasons: [rejectReason],
      matchedAllowedRecipients: recipientResult.matchedAllowedRecipients,
      rejectedRecipients: recipientResult.rejectedRecipients,
    };
  }

  const fromMailboxes = extractMailboxes(
    email.from ?? normalizedHeaders["from"]?.[0]
  );
  const replyToMailboxes = extractMailboxes(
    email.replyTo,
    normalizedHeaders["reply-to"]
  );
  const returnPathMailboxes = extractMailboxes(
    email.returnPath,
    normalizedHeaders["return-path"]
  );
  const senderMailboxes = extractMailboxes(
    email.sender,
    normalizedHeaders["sender"]
  );

  const fromDomains = fromMailboxes.map((m) => m.domain);
  const fromDisplayNames = fromMailboxes.map((m) => m.displayName);
  const replyToDomains = replyToMailboxes.map((m) => m.domain);
  const returnPathDomains = returnPathMailboxes.map((m) => m.domain);
  const senderDomains = senderMailboxes.map((m) => m.domain);

  const allFromOfficialOpenAi =
    fromDomains.length > 0 && fromDomains.every(isOfficialOpenAiDomain);

  const claimsOpenAi =
    fromDomains.some(
      (d) => isOfficialOpenAiDomain(d) || isLookalikeOpenAiDomain(d)
    ) ||
    fromDisplayNames.some((name) => /(openai|chatgpt)/i.test(name)) ||
    replyToDomains.some(
      (d) => isOfficialOpenAiDomain(d) || isLookalikeOpenAiDomain(d)
    ) ||
    returnPathDomains.some(
      (d) => isOfficialOpenAiDomain(d) || isLookalikeOpenAiDomain(d)
    ) ||
    senderDomains.some(
      (d) => isOfficialOpenAiDomain(d) || isLookalikeOpenAiDomain(d)
    );

  const auth = parseAuthenticationResults(normalizedHeaders);
  const reasons: InboundPolicyReason[] = [];

  if (claimsOpenAi) {
    const hasLookalikeDomain =
      fromDomains.some(isLookalikeOpenAiDomain) ||
      replyToDomains.some(isLookalikeOpenAiDomain) ||
      returnPathDomains.some(isLookalikeOpenAiDomain) ||
      senderDomains.some(isLookalikeOpenAiDomain);

    if (hasLookalikeDomain) {
      reasons.push("spoofed_openai_lookalike_domain");
    }

    const claimsOpenAiInDisplayOrReplyTo =
      fromDisplayNames.some((name) => /(openai|chatgpt)/i.test(name)) ||
      replyToDomains.some(
        (d) => isOfficialOpenAiDomain(d) || isLookalikeOpenAiDomain(d)
      );

    const hasMixedOrNonOfficialFrom =
      fromDomains.length > 0 && !allFromOfficialOpenAi;

    if (
      (claimsOpenAiInDisplayOrReplyTo && !allFromOfficialOpenAi) ||
      (hasMixedOrNonOfficialFrom && !fromDomains.some(isLookalikeOpenAiDomain))
    ) {
      reasons.push("spoofed_openai_display_name");
    }

    if (
      hasOpenAiPhishingIndicators(normalizedHeaders, email.html, email.text)
    ) {
      reasons.push("openai_phishing_indicators");
    }

    const resendAuthValid =
      auth.hasResendEntry &&
      !auth.anyResendFailure &&
      auth.resendEntries.every(
        (entry) =>
          entry.dmarc === "pass" &&
          (!entry.headerFrom || isOfficialOpenAiDomain(entry.headerFrom))
      ) &&
      auth.resendEntries.some(
        (entry) => entry.dkim === "pass" || entry.spf === "pass"
      );

    if (!resendAuthValid) {
      reasons.push("unauthenticated_openai_sender");
    }

    if (
      replyToDomains.length > 0 &&
      replyToDomains.some((d) => !isOfficialOpenAiDomain(d))
    ) {
      reasons.push("spoofed_openai_reply_to");
    }

    if (returnPathDomains.length > 0) {
      const returnPathRejected =
        returnPathDomains.some(isLookalikeOpenAiDomain) ||
        auth.dmarc !== "pass" ||
        auth.spf === "fail" ||
        auth.spf === "softfail";

      if (
        returnPathRejected &&
        !reasons.includes("spoofed_openai_lookalike_domain") &&
        !reasons.includes("unauthenticated_openai_sender")
      ) {
        reasons.push("spoofed_openai_return_path");
      }
    }

    if (reasons.length > 0) {
      return {
        decision: "reject",
        allowed: false,
        reason: reasons[0],
        reasons,
        matchedAllowedRecipients: recipientResult.matchedAllowedRecipients,
        rejectedRecipients: recipientResult.rejectedRecipients,
      };
    }

    return {
      decision: "allow",
      allowed: true,
      reason: "allowed_authenticated_openai",
      reasons: ["allowed_authenticated_openai"],
      matchedAllowedRecipients: recipientResult.matchedAllowedRecipients,
      rejectedRecipients: recipientResult.rejectedRecipients,
    };
  }

  if (auth.anyDmarcRejectFailure) {
    reasons.push("dmarc_reject_policy_failed");
  }

  const hasPhpOriginatingScript =
    (normalizedHeaders["x-php-originating-script"]?.length ?? 0) > 0;
  const hasAuthFailure = auth.entries.some(
    (entry) =>
      entry.spf === "fail" || entry.spf === "softfail" || entry.dmarc === "fail"
  );

  if (hasPhpOriginatingScript && hasAuthFailure) {
    reasons.push("suspicious_php_relay");
  }

  if (reasons.length > 0) {
    return {
      decision: "reject",
      allowed: false,
      reason: reasons[0],
      reasons,
      matchedAllowedRecipients: recipientResult.matchedAllowedRecipients,
      rejectedRecipients: recipientResult.rejectedRecipients,
    };
  }

  return {
    decision: "allow",
    allowed: true,
    reason: "allowed_recipient",
    reasons: ["allowed_recipient"],
    matchedAllowedRecipients: recipientResult.matchedAllowedRecipients,
    rejectedRecipients: recipientResult.rejectedRecipients,
  };
}
