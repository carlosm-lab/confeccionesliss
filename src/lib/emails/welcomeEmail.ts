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
  surfaceLow: "#f3f4f6",
  onSurface: "#191c1e",
  onSurfaceVariant: "#444650",
  outlineVariant: "#c4c6d1",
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
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${BRAND_COLORS.surface};font-family:'Manrope',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND_COLORS.onSurface};-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${BRAND_COLORS.surface};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background-color:${BRAND_COLORS.surfaceLowest};border:1px solid ${BRAND_COLORS.outlineVariant};border-radius:12px;overflow:hidden;">
            <!-- Header Ejecutivo -->
            <tr>
              <td style="background-color:${BRAND_COLORS.primary};padding:28px 32px;text-align:left;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <img src="${logoUrl}" alt="Confecciones Liss" width="160" style="display:block;height:auto;max-width:160px;border:0;" />
                    </td>
                    <td style="vertical-align:middle;text-align:right;">
                      <span style="display:inline-block;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND_COLORS.primaryContainer};">
                        San Miguel · El Salvador
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Cuerpo Principal -->
            <tr>
              <td style="padding:32px 32px 24px 32px;">
                <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND_COLORS.primary};">
                  Registro confirmado
                </p>
                <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.3;font-weight:700;color:${BRAND_COLORS.onSurface};">
                  Bienvenido/a a Confecciones Liss
                </h1>
                <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:${BRAND_COLORS.onSurface};">
                  ${greetingHtml}
                </p>
                <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:${BRAND_COLORS.onSurfaceVariant};">
                  Nos complace darle la bienvenida a nuestra plataforma digital. Su cuenta ha quedado habilitada correctamente para explorar nuestra línea de scrubs médicos, uniformes universitarios y prendas confeccionadas a la medida con altos estándares de calidad.
                </p>
                <p style="margin:0 0 24px 0;font-size:15px;line-height:1.65;color:${BRAND_COLORS.onSurfaceVariant};">
                  Desde su cuenta podrá guardar modelos favoritos, gestionar cotizaciones en su carrito y coordinar pedidos individuales o institucionales directamente con nuestro taller en San Miguel.
                </p>

                <!-- CTA Sobrio -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px 0;">
                  <tr>
                    <td style="background-color:${BRAND_COLORS.primary};border-radius:8px;">
                      <a href="${catalogUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:600;color:${BRAND_COLORS.onPrimary};text-decoration:none;letter-spacing:0.01em;">
                        Explorar catálogo oficial
                      </a>
                    </td>
                  </tr>
                </table>

                <!-- Bloque de Canales Oficiales de Recepción -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${BRAND_COLORS.surfaceLow};border-left:3px solid ${BRAND_COLORS.primary};border-radius:8px;">
                  <tr>
                    <td style="padding:20px 22px;">
                      <p style="margin:0 0 12px 0;font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:${BRAND_COLORS.primary};">
                        Canales oficiales de atención por correo
                      </p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td style="padding:0 0 12px 0;border-bottom:1px solid ${BRAND_COLORS.outlineVariant};">
                            <p style="margin:0 0 2px 0;font-size:13px;font-weight:700;color:${BRAND_COLORS.onSurface};">
                              Clientes y soporte
                            </p>
                            <p style="margin:0 0 2px 0;font-size:13px;">
                              <a href="mailto:${supportEmail}" style="color:${BRAND_COLORS.primary};font-weight:600;text-decoration:none;">${supportEmail}</a>
                            </p>
                            <p style="margin:0;font-size:12px;line-height:1.5;color:${BRAND_COLORS.onSurfaceVariant};">
                              Consultas generales, asesoría de tallas, seguimiento de pedidos y atención al cliente.
                            </p>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:12px 0 0 0;">
                            <p style="margin:0 0 2px 0;font-size:13px;font-weight:700;color:${BRAND_COLORS.onSurface};">
                              Alianzas y ventas corporativas
                            </p>
                            <p style="margin:0 0 2px 0;font-size:13px;">
                              <a href="mailto:${businessEmail}" style="color:${BRAND_COLORS.primary};font-weight:600;text-decoration:none;">${businessEmail}</a>
                            </p>
                            <p style="margin:0;font-size:12px;line-height:1.5;color:${BRAND_COLORS.onSurfaceVariant};">
                              Convenios institucionales, cotizaciones al mayoreo, clínicas, universidades y proveedores.
                            </p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Información del Taller y Aviso No-Reply -->
            <tr>
              <td style="padding:20px 32px 26px 32px;background-color:${BRAND_COLORS.surface};border-top:1px solid ${BRAND_COLORS.outlineVariant};">
                <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:${BRAND_COLORS.onSurface};font-weight:600;">
                  Confecciones Liss · ${escapeHtml(siteConfig.address.full)}
                </p>
                <p style="margin:0 0 10px 0;font-size:12px;line-height:1.5;color:${BRAND_COLORS.onSurfaceVariant};">
                  WhatsApp: ${escapeHtml(siteConfig.phone)} · Horario: ${escapeHtml(siteConfig.schedule)} · <a href="${contactUrl}" style="color:${BRAND_COLORS.primary};text-decoration:underline;">Ver ubicación y contacto</a>
                </p>
                <p style="margin:0;font-size:11px;line-height:1.5;color:${BRAND_COLORS.onSurfaceVariant};">
                  Aviso: Este mensaje fue emitido desde <strong>${notificationsEmail}</strong>, un canal oficial exclusivo para envío de notificaciones automáticas que no admite respuestas. Para recibir atención personalizada, escriba a <a href="mailto:${supportEmail}" style="color:${BRAND_COLORS.primary};text-decoration:underline;">${supportEmail}</a> o <a href="mailto:${businessEmail}" style="color:${BRAND_COLORS.primary};text-decoration:underline;">${businessEmail}</a>.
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
    "CANALES OFICIALES DE ATENCIÓN POR CORREO:",
    `- Clientes y soporte: ${supportEmail} (consultas, asesoría de tallas, seguimiento de pedidos y atención al cliente)`,
    `- Alianzas y ventas corporativas: ${businessEmail} (convenios institucionales, cotizaciones al mayoreo, clínicas, universidades y proveedores)`,
    "",
    `WhatsApp: ${siteConfig.phone}`,
    `Dirección: ${siteConfig.address.full}`,
    `Horario: ${siteConfig.schedule}`,
    `Más información: ${contactUrl}`,
    "",
    `Aviso: ${notificationsEmail} es un canal oficial exclusivo para envío de notificaciones que no admite respuestas. Escríbanos a ${supportEmail} o ${businessEmail}.`,
  ].join("\n");

  return { subject, html, text };
}
