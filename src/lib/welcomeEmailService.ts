import "server-only";
import { env } from "@/env";
import { siteConfig } from "@/config/site";
import { logger } from "@/lib/logger";
import { buildWelcomeEmail } from "./emails/welcomeEmail";

export interface SendWelcomeEmailParams {
  to: string;
  fullName?: string | null;
}

export interface SendWelcomeEmailResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

const RESEND_API_ENDPOINT = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 5000;

export async function sendWelcomeEmail({
  to,
  fullName,
}: SendWelcomeEmailParams): Promise<SendWelcomeEmailResult> {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn(
      "[welcomeEmail] RESEND_API_KEY no configurada; omitiendo envío."
    );
    return { ok: false, skipped: true, error: "missing_api_key" };
  }

  const recipient = to.trim();
  if (!recipient || !recipient.includes("@")) {
    return { ok: false, error: "invalid_recipient" };
  }

  const { subject, html, text } = buildWelcomeEmail({
    email: recipient,
    fullName,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);

  try {
    const response = await fetch(RESEND_API_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Confecciones Liss <${siteConfig.emails.notifications}>`,
        to: [recipient],
        reply_to: siteConfig.emails.support,
        subject,
        html,
        text,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      logger.error(
        `[welcomeEmail] Resend respondió ${response.status}: ${errorText.slice(0, 200)}`
      );
      return { ok: false, error: `resend_${response.status}` };
    }

    return { ok: true };
  } catch (err) {
    logger.error("[welcomeEmail] Error enviando correo de bienvenida:", err);
    return { ok: false, error: "network_or_timeout" };
  } finally {
    clearTimeout(timer);
  }
}
