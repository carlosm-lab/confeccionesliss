import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { env } from "@/env";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
} as const;

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;
const MAX_BODY_BYTES = 4096;
const MAX_PATH_LENGTH = 256;
const VALID_PATH_REGEX = /^\/(?:[a-zA-Z0-9\-_]+(?:\/[a-zA-Z0-9\-_]+)*)?$/;

const ipHits = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  const forwardedFor = req.headers
    .get("x-vercel-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  if (forwardedFor) return forwardedFor;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function checkRateLimit(ip: string, now: number): number | null {
  if (ipHits.size > 1000) {
    for (const [key, val] of ipHits.entries()) {
      if (now >= val.resetAt) ipHits.delete(key);
    }
  }

  const hit = ipHits.get(ip);
  if (hit && now < hit.resetAt) {
    hit.count += 1;
    if (hit.count > RATE_LIMIT) {
      return Math.max(1, Math.ceil((hit.resetAt - now) / 1000));
    }
    return null;
  }

  ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
  return null;
}

function extractHeaderSecret(request: NextRequest): string | null {
  const customHeader = request.headers.get("x-revalidate-secret")?.trim();
  if (customHeader) return customHeader;

  const authHeader = request.headers.get("authorization");
  if (!authHeader) return null;

  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  const token = match?.[1]?.trim();
  return token || null;
}

/**
 * SEC-08: Verificación en tiempo constante contra ataques de canal lateral (timing attacks),
 * usando hashes SHA-256 de longitud fija para evitar fugas por longitud.
 */
function isSecretValid(providedSecret: string | null | undefined): boolean {
  const expectedSecret = env.REVALIDATE_SECRET;
  if (
    typeof providedSecret !== "string" ||
    providedSecret.length === 0 ||
    typeof expectedSecret !== "string" ||
    expectedSecret.length < 16
  ) {
    return false;
  }

  const providedDigest = crypto
    .createHash("sha256")
    .update(providedSecret, "utf8")
    .digest();
  const expectedDigest = crypto
    .createHash("sha256")
    .update(expectedSecret, "utf8")
    .digest();

  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

function isValidRevalidatePath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.length === 0 || value.length > MAX_PATH_LENGTH) return false;
  if (!value.startsWith("/")) return false;
  if (
    value.includes("..") ||
    value.includes("//") ||
    value.includes("\\") ||
    value.includes("?") ||
    value.includes("#")
  ) {
    return false;
  }
  if (/[\s\x00-\x1f\x7f]/.test(value)) return false;
  return VALID_PATH_REGEX.test(value);
}

function handleRevalidation(path: string) {
  revalidatePath(path);
  if (path === "/") {
    revalidatePath("/catalogo");
    revalidatePath("/(public)", "page");
    revalidatePath("/(public)/catalogo", "page");
    revalidatePath("/", "layout");
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const retryAfterSeconds = checkRateLimit(ip, Date.now());
  if (retryAfterSeconds !== null) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(retryAfterSeconds),
        },
      }
    );
  }

  const secret = extractHeaderSecret(request);
  if (!isSecretValid(secret)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (
      !Number.isFinite(contentLength) ||
      contentLength < 0 ||
      contentLength > MAX_BODY_BYTES
    ) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
  }

  let path = "/";
  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (rawBody.trim().length > 0) {
      const parsed: unknown = JSON.parse(rawBody);
      if (
        parsed === null ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        return NextResponse.json(
          { error: "Invalid JSON body" },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const candidate = (parsed as { path?: unknown }).path;
      if (candidate !== undefined) {
        if (!isValidRevalidatePath(candidate)) {
          return NextResponse.json(
            { error: "Invalid path" },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }
        path = candidate;
      }
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    handleRevalidation(path);
    return NextResponse.json(
      {
        success: true,
        message: `Revalidation triggered successfully for path: ${path}`,
        timestamp: new Date().toISOString(),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    logger.error("[api/revalidate] Failed to revalidate path:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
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
