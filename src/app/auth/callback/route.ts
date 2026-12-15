import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { isValidRelativeUrl } from "@/lib/sanitize";
import { sendWelcomeEmail } from "@/lib/welcomeEmailService";
import { logger } from "@/lib/logger";

function normalizeAuthCookieOptions(options?: CookieOptions): CookieOptions {
  return {
    ...options,
    path: options?.path ?? "/",
    sameSite: options?.sameSite ?? "lax",
    secure: process.env.NODE_ENV === "production" ? true : options?.secure,
  };
}

// ─────────────────────────────────────────────────────────────
// /auth/callback — Intercambia el ?code= de OAuth por una sesión
// Redirige según el rol: admins → /admin, usuarios → /
// SEC-005: El callback ya no redirige ciegamente a /admin.
// La cookie de sesión se fija en el redirect response correctamente.
// ─────────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextParam = requestUrl.searchParams.get("next");

  // Validar origin para prevenir Host Header Tampering / Open Redirect
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const baseUrl = siteUrl ? new URL(siteUrl).origin : requestUrl.origin;

  if (code) {
    // Fallback inicial en caso de error
    const redirectFallback = NextResponse.redirect(
      `${baseUrl}/admin/login?error=auth_callback_failed`
    );

    const pendingCookies: Array<{
      name: string;
      value: string;
      options: CookieOptions;
    }> = [];

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              const normalizedOptions = normalizeAuthCookieOptions(options);
              pendingCookies.push({
                name,
                value,
                options: normalizedOptions,
              });
              redirectFallback.cookies.set(name, value, normalizedOptions);
            });
          },
        },
      }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      if (data.user.email) {
        try {
          const { data: claimed, error: claimError } = await supabase.rpc(
            "claim_welcome_email"
          );
          if (claimError) {
            logger.warn(
              "[auth/callback] claim_welcome_email error:",
              claimError.message
            );
          } else if (claimed === true) {
            const meta = data.user.user_metadata as
              | Record<string, unknown>
              | undefined;
            const rawName =
              typeof meta?.full_name === "string"
                ? meta.full_name
                : typeof meta?.name === "string"
                  ? meta.name
                  : null;
            const sendResult = await sendWelcomeEmail({
              to: data.user.email,
              fullName: rawName,
            });
            if (!sendResult.ok) {
              await supabase.rpc("release_welcome_email");
            }
          }
        } catch (welcomeErr) {
          logger.warn(
            "[auth/callback] Non-blocking welcome email failure:",
            welcomeErr
          );
        }
      }

      const userRole = data.user.app_metadata?.role;
      let redirectTo = userRole === "admin" ? "/admin" : "/";

      // Validar si viene un parámetro 'next' seguro (SEC-13)
      if (nextParam && isValidRelativeUrl(nextParam)) {
        redirectTo = nextParam;
      }

      const successResponse = NextResponse.redirect(`${baseUrl}${redirectTo}`);
      pendingCookies.forEach(({ name, value, options }) => {
        successResponse.cookies.set(name, value, options);
      });
      return successResponse;
    }

    console.error("[auth/callback] Error exchanging code:", error?.message);
    return redirectFallback;
  }

  return NextResponse.redirect(
    `${baseUrl}/admin/login?error=auth_callback_failed`
  );
}
