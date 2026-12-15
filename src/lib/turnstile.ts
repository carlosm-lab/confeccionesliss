import { env } from "@/env";

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SITEVERIFY_TIMEOUT_MS = 5000;

export interface VerifyTurnstileParams {
  token?: string;
  remoteIp?: string;
}

export interface VerifyTurnstileResult {
  ok: boolean;
  reason: string;
  errorCodes?: string[];
}

interface SiteverifyResponse {
  success?: boolean;
  "error-codes"?: unknown;
}

export async function verifyTurnstileToken({
  token,
  remoteIp,
}: VerifyTurnstileParams): Promise<VerifyTurnstileResult> {
  const secret = env.TURNSTILE_SECRET_KEY?.trim();
  const trimmedToken = token?.trim();
  const isProd = env.NODE_ENV === "production";

  if (isProd) {
    if (!secret) {
      return { ok: false, reason: "missing_secret_key" };
    }
    if (!trimmedToken) {
      return { ok: false, reason: "missing_token" };
    }
  } else {
    if (!secret) {
      return { ok: true, reason: "dev_bypass_no_secret" };
    }
    if (!trimmedToken) {
      return { ok: false, reason: "missing_token" };
    }
  }

  const params = new URLSearchParams({
    secret,
    response: trimmedToken,
  });

  if (remoteIp && remoteIp !== "unknown-client") {
    params.set("remoteip", remoteIp);
  }

  try {
    const res = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
      signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
    });

    if (!res.ok) {
      return { ok: false, reason: "verification_failed" };
    }

    const data = (await res.json()) as SiteverifyResponse;
    const errorCodes = Array.isArray(data?.["error-codes"])
      ? data["error-codes"].filter(
          (code): code is string => typeof code === "string"
        )
      : undefined;

    if (data?.success === true) {
      return { ok: true, reason: "verified" };
    }

    return {
      ok: false,
      reason: "verification_failed",
      ...(errorCodes && errorCodes.length > 0 ? { errorCodes } : {}),
    };
  } catch {
    return { ok: false, reason: "verification_failed" };
  }
}
