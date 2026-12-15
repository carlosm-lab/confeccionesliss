import { siteConfig } from "@/config/site";

export interface WelcomeEmailInput {
  fullName?: string | null;
  email: string;
}

export interface WelcomeEmailContent {
  subject: string;
  html: string;
  text: string;
}

// Paleta oficial extraída de src/app/globals.css
const BRAND_COLORS = {
  primary: "#143067",
  primaryContainer: "#d7dffc",
  onPrimary: "#ffffff",
  surface: "#f8f9fb",
  surfaceLowest: "#ffffff",
  onSurface: "#191c1e",
  onSurfaceVariant: "#444650",
  outlineVariant: "#e1e2e4",
} as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveDisplayName(fullName?: string | null): string {
  const cleaned = (fullName ?? "").trim().replace(/\s+/g, " ");
  return cleaned.length >= 2 ? cleaned.slice(0, 80) : "";
}

export function buildWelcomeEmail({
  fullName,
}: WelcomeEmailInput): WelcomeEmailContent {
  const safeDisplayName = resolveDisplayName(fullName);
  const greetingHtml = safeDisplayName
    ? `Estimado/a <strong>${escapeHtml(safeDisplayName)}</strong>,`
    : "Estimado/a cliente,";
  const greetingText = safeDisplayName
    ? `Estimado/a ${safeDisplayName},`
    : "Estimado/a cliente,";

  const supportEmail = siteConfig.emails.support;
  const businessEmail = siteConfig.emails.business;
  const notificationsEmail = siteConfig.emails.notifications;
  const logoUrl = `${siteConfig.url}/logo-white.png`;
  const catalogUrl = `${siteConfig.url}/catalogo`;
  const contactUrl = `${siteConfig.url}/contacto`;

  const subject = "Bienvenido/a a Confecciones Liss — Tu cuenta está activa";

  const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>${escapeHtml(subject)}</title>
    <style>
      @media only screen and (max-width: 600px) {
        .email-header,
        .email-section,
        .email-footer {
          padding-left: 20px !important;
          padding-right: 20px !important;
        }
        .email-title {
          font-size: 22px !important;
          line-height: 1.28 !important;
        }
        .email-cta {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
          text-align: center !important;
        }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:${BRAND_COLORS.surfaceLowest};font-family:'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND_COLORS.onSurface};-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${BRAND_COLORS.surfaceLowest};">
      <tr>
        <td align="center" style="padding:0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background-color:${BRAND_COLORS.surfaceLowest};">
            <!-- Header Full-Bleed en una sola columna (óptimo en móvil y escritorio) -->
            <tr>
              <td class="email-header" style="background-color:${BRAND_COLORS.primary};padding:24px 28px;text-align:left;">
                <img src="${logoUrl}" alt="Confecciones Liss" width="148" style="display:block;height:auto;max-width:148px;border:0;margin:0 0 8px 0;" />
                <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND_COLORS.primaryContainer};">
                  San Miguel · El Salvador
                </p>
              </td>
            </tr>

            <!-- Bienvenida -->
            <tr>
              <td class="email-section" style="padding:28px 28px 24px 28px;">
                <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND_COLORS.primary};">
                  Registro confirmado
                </p>
                <h1 class="email-title" style="margin:0 0 18px 0;font-size:24px;line-height:1.25;font-weight:700;color:${BRAND_COLORS.onSurface};">
                  Bienvenido/a a Confecciones Liss
                </h1>
                <p style="margin:0 0 14px 0;font-size:16px;line-height:1.65;color:${BRAND_COLORS.onSurface};">
                  ${greetingHtml}
                </p>
                <p style="margin:0 0 14px 0;font-size:16px;line-height:1.65;color:${BRAND_COLORS.onSurfaceVariant};">
                  Su cuenta ha quedado habilitada correctamente. Desde ahora puede explorar nuestra línea de scrubs médicos, uniformes universitarios y prendas confeccionadas a la medida con altos estándares de calidad.
                </p>
                <p style="margin:0 0 24px 0;font-size:16px;line-height:1.65;color:${BRAND_COLORS.onSurfaceVariant};">
                  También podrá guardar sus modelos favoritos, gestionar cotizaciones en su carrito y coordinar pedidos individuales o institucionales directamente con nuestro taller.
                </p>

                <!-- CTA único ancho completo en móvil -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td>
                      <a href="${catalogUrl}" target="_blank" rel="noopener noreferrer" class="email-cta" style="display:inline-block;background-color:${BRAND_COLORS.primary};color:${BRAND_COLORS.onPrimary};font-size:15px;font-weight:600;line-height:1.2;text-decoration:none;padding:15px 26px;border-radius:6px;letter-spacing:0.01em;">
                        Explorar catálogo oficial
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Divisor plano -->
            <tr>
              <td class="email-section" style="padding:0 28px;">
                <div style="height:1px;line-height:1px;font-size:1px;background-color:${BRAND_COLORS.outlineVariant};">&nbsp;</div>
              </td>
            </tr>

            <!-- Canales oficiales planos (sin tarjetas anidadas) -->
            <tr>
              <td class="email-section" style="padding:24px 28px 8px 28px;">
                <p style="margin:0 0 16px 0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND_COLORS.primary};">
                  Canales oficiales de recepción por correo
                </p>

                <!-- Fila 1: Clientes y soporte -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom:1px solid ${BRAND_COLORS.outlineVariant};">
                  <tr>
                    <td style="padding:0 0 16px 0;">
                      <p style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:${BRAND_COLORS.onSurface};">
                        Clientes y soporte
                      </p>
                      <p style="margin:0 0 6px 0;font-size:15px;line-height:1.5;">
                        <a href="mailto:${supportEmail}" style="color:${BRAND_COLORS.primary};font-weight:600;text-decoration:underline;display:inline-block;padding:2px 0;">${supportEmail}</a>
                      </p>
                      <p style="margin:0;font-size:14px;line-height:1.55;color:${BRAND_COLORS.onSurfaceVariant};">
                        Consultas generales, asesoría de tallas, seguimiento de pedidos y atención al cliente.
                      </p>
                    </td>
                  </tr>
                </table>

                <!-- Fila 2: Alianzas y ventas corporativas -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding:16px 0 20px 0;">
                      <p style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:${BRAND_COLORS.onSurface};">
                        Alianzas y ventas corporativas
                      </p>
                      <p style="margin:0 0 6px 0;font-size:15px;line-height:1.5;">
                        <a href="mailto:${businessEmail}" style="color:${BRAND_COLORS.primary};font-weight:600;text-decoration:underline;display:inline-block;padding:2px 0;">${businessEmail}</a>
                      </p>
                      <p style="margin:0;font-size:14px;line-height:1.55;color:${BRAND_COLORS.onSurfaceVariant};">
                        Convenios institucionales, cotizaciones al mayoreo, clínicas, universidades y proveedores.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Pie plano en superficie suave -->
            <tr>
              <td class="email-footer" style="padding:20px 28px 28px 28px;background-color:${BRAND_COLORS.surface};border-top:1px solid ${BRAND_COLORS.outlineVariant};">
                <p style="margin:0 0 6px 0;font-size:13px;line-height:1.55;color:${BRAND_COLORS.onSurface};font-weight:600;">
                  Confecciones Liss · ${escapeHtml(siteConfig.address.full)}
                </p>
                <p style="margin:0 0 12px 0;font-size:13px;line-height:1.55;color:${BRAND_COLORS.onSurfaceVariant};">
                  WhatsApp: ${escapeHtml(siteConfig.phone)}<br />
                  Horario: ${escapeHtml(siteConfig.schedule)}<br />
                  <a href="${contactUrl}" style="color:${BRAND_COLORS.primary};font-weight:600;text-decoration:underline;display:inline-block;padding-top:4px;">Ver ubicación y contacto</a>
                </p>
                <p style="margin:0;font-size:12px;line-height:1.55;color:${BRAND_COLORS.onSurfaceVariant};">
                  Aviso: Este correo fue enviado desde <strong>${notificationsEmail}</strong>, un canal oficial exclusivo de envío que no admite respuestas. Para atención personalizada, escriba a <a href="mailto:${supportEmail}" style="color:${BRAND_COLORS.primary};text-decoration:underline;">${supportEmail}</a> o <a href="mailto:${businessEmail}" style="color:${BRAND_COLORS.primary};text-decoration:underline;">${businessEmail}</a>.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    "CONFECCIONES LISS — San Miguel, El Salvador",
    "",
    greetingText,
    "",
    "Bienvenido/a a Confecciones Liss. Su cuenta ha quedado habilitada correctamente en nuestra plataforma.",
    `Puede explorar nuestro catálogo oficial en: ${catalogUrl}`,
    "",
    "CANALES OFICIALES DE RECEPCIÓN POR CORREO:",
    `- Clientes y soporte: ${supportEmail} (consultas, asesoría de tallas, seguimiento de pedidos y atención al cliente)`,
    `- Alianzas y ventas corporativas: ${businessEmail} (convenios institucionales, cotizaciones al mayoreo, clínicas, universidades y proveedores)`,
    "",
    `WhatsApp: ${siteConfig.phone}`,
    `Dirección: ${siteConfig.address.full}`,
    `Horario: ${siteConfig.schedule}`,
    `Más información: ${contactUrl}`,
    "",
    `Aviso: ${notificationsEmail} es un canal oficial exclusivo de envío que no admite respuestas. Escríbanos a ${supportEmail} o ${businessEmail}.`,
  ].join("\n");

  return { subject, html, text };
}
