"use server";

import { isIP } from "node:net";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/env";
import { logger } from "@/lib/logger";
import { checkIpRateLimit } from "@/lib/rateLimit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  contactSubmissionSchema,
  type ContactFormData,
  type ContactSubmissionData,
} from "@/schemas/contactSchema";

const CONTACT_RATE_LIMIT_MAX = 5;
const CONTACT_RATE_LIMIT_WINDOW_SECONDS = 600;

type ActionResult =
  | { success: true }
  | {
      success: false;
      error: string;
      fieldErrors?: Partial<Record<keyof ContactFormData, string>>;
    };

function normalizeIpCandidate(raw: string | undefined): string | null {
  if (!raw) return null;
  let candidate = raw.trim();
  if (!candidate) return null;

  // Strip IPv6 brackets and optional port: [2001:db8::1]:1234
  if (candidate.startsWith("[")) {
    const endBracket = candidate.indexOf("]");
    if (endBracket > 1) {
      candidate = candidate.slice(1, endBracket);
    }
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    // Strip IPv4 port: 1.2.3.4:1234
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }

  return isIP(candidate) !== 0 ? candidate : null;
}

function extractClientIp(headerStore: Headers): string {
  const candidates = [
    headerStore.get("x-vercel-forwarded-for")?.split(",")[0],
    headerStore.get("x-real-ip") ?? undefined,
  ];

  for (const raw of candidates) {
    const validIp = normalizeIpCandidate(raw);
    if (validIp) {
      return validIp;
    }
  }

  return "unknown-client";
}

export async function sendContactMessage(
  data: ContactSubmissionData
): Promise<ActionResult> {
  // 1. Strict server-side validation with Zod
  const parsed = contactSubmissionSchema.safeParse(data);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof ContactFormData, string>> = {};
    const flatErrors = parsed.error.flatten().fieldErrors;
    const formKeys: Array<keyof ContactFormData> = [
      "nombre",
      "email",
      "telefono",
      "asunto",
      "mensaje",
    ];
    for (const k of formKeys) {
      const msg = flatErrors[k]?.[0];
      if (msg) {
        fieldErrors[k] = msg;
      }
    }
    return { success: false, error: "Datos inválidos", fieldErrors };
  }

  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);

  // SEC-05: Usar estrictamente la clave anónima pública para respetar las directivas RLS
  const supabase = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false },
    }
  );

  // 2. IP-only rate limit (Upstash Redis with bounded in-memory fallback)
  const rateLimit = await checkIpRateLimit({
    keyPrefix: "contact:ip",
    ip: clientIp,
    limit: CONTACT_RATE_LIMIT_MAX,
    windowSeconds: CONTACT_RATE_LIMIT_WINDOW_SECONDS,
  });

  if (!rateLimit.allowed) {
    try {
      await supabase.from("security_events").insert({
        event_type: "contact_rate_limit_exceeded",
        payload: {
          ip: clientIp,
          count: CONTACT_RATE_LIMIT_MAX,
          retryAfterSeconds: rateLimit.retryAfterSeconds,
          backend: rateLimit.backend,
        },
        url: "/contacto",
      });
    } catch {}

    return {
      success: false,
      error:
        "Has enviado varios mensajes recientemente. Por favor espera 10 minutos antes de intentar de nuevo.",
    };
  }

  // 3. Cloudflare Turnstile verification (fail-closed in production)
  const turnstileResult = await verifyTurnstileToken({
    token: parsed.data.turnstileToken,
    remoteIp: clientIp,
  });

  if (!turnstileResult.ok) {
    logger.warn("[sendContactMessage] Turnstile verification failed", {
      reason: turnstileResult.reason,
      errorCodes: turnstileResult.errorCodes,
      ip: clientIp,
    });
    return {
      success: false,
      error:
        "No pudimos verificar la validación anti-spam. Recarga la página e inténtalo de nuevo.",
    };
  }

  // 4. Insert message via anon client respecting RLS
  const { error } = await supabase.from("messages").insert([
    {
      name: parsed.data.nombre,
      email: parsed.data.email,
      phone: parsed.data.telefono || null,
      subject: parsed.data.asunto,
      message: parsed.data.mensaje,
    },
  ]);

  if (error) {
    logger.error("[sendContactMessage] Supabase error:", error.message);
    return {
      success: false,
      error: "No pudimos enviar tu mensaje. Inténtalo de nuevo.",
    };
  }

  // Best-effort security audit event
  try {
    await supabase.from("security_events").insert({
      event_type: "contact_message_sent",
      payload: {
        subject: parsed.data.asunto,
        ip: clientIp,
      },
      url: "/contacto",
    });
  } catch {}

  return { success: true };
}
