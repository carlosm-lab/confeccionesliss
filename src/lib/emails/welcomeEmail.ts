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

// Paleta y tokens tomados de la plantilla Stitch aprobada
const STITCH_TOKENS = {
  navy: "#143067",
  navySoft: "#EEF0FF",
  bronze: "#8B4F26",
  onPrimary: "#FFFFFF",
  primaryContainer: "#D9E2FF",
  onPrimaryContainer: "#001946",
  surface: "#FEFBFF",
  surfaceContainer: "#F1F0F5",
  surfaceContainerLow: "#F7F7FC",
  onSurface: "#1A1B1F",
  onSurfaceVariant: "#5E5E63",
  outlineVariant: "#E3E2E7",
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
  const headlineHtml = safeDisplayName
    ? `¡Hola, ${escapeHtml(safeDisplayName)}! Bienvenido/a a Confecciones Liss`
    : "¡Hola! Bienvenido/a a Confecciones Liss";
  const greetingText = safeDisplayName
    ? `¡Hola, ${safeDisplayName}! Bienvenido/a a Confecciones Liss.`
    : "¡Hola! Bienvenido/a a Confecciones Liss.";

  const supportEmail = siteConfig.emails.support;
  const businessEmail = siteConfig.emails.business;
  const notificationsEmail = siteConfig.emails.notifications;
  const logoUrl = `${siteConfig.url}/logo-white.png`;
  const catalogUrl = `${siteConfig.url}/catalogo`;
  const contactUrl = `${siteConfig.url}/contacto`;
  const iconCheckroom = `${siteConfig.url}/images/email/checkroom-white.png`;
  const iconSupport = `${siteConfig.url}/images/email/support-agent-navy.png`;
  const iconHandshake = `${siteConfig.url}/images/email/handshake-navy.png`;
  const iconInfo = `${siteConfig.url}/images/email/info-navy.png`;

  const subject = "Bienvenido/a a Confecciones Liss — Tu cuenta fue creada";

  const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>${escapeHtml(subject)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Alike&family=Lato:wght@400;700&family=Source+Code+Pro:wght@600&display=swap" rel="stylesheet" />
    <style>
      @media only screen and (max-width: 480px) {
        .stitch-pad {
          padding-left: 20px !important;
          padding-right: 20px !important;
        }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:${STITCH_TOKENS.surfaceContainer};color:${STITCH_TOKENS.onSurface};font-family:'Lato',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${STITCH_TOKENS.surfaceContainer};">
      <tr>
        <td align="center" style="padding:0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:448px;width:100%;background-color:${STITCH_TOKENS.surface};">
            <!-- Encabezado institucional azul marino #143067 con el logo -->
            <tr>
              <td class="stitch-pad" align="center" style="background-color:${STITCH_TOKENS.navy};padding:32px 20px;text-align:center;">
                <img src="${logoUrl}" alt="Emblema de Confecciones Liss" width="112" style="display:block;width:112px;height:auto;border:0;margin:0 auto 10px auto;" />
                <p style="margin:0;font-family:'Lato',Arial,sans-serif;font-size:12px;line-height:16px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${STITCH_TOKENS.primaryContainer};">
                  San Miguel · Desde 2005
                </p>
              </td>
            </tr>

            <!-- Saludo y bienvenida -->
            <tr>
              <td class="stitch-pad" style="padding:32px 20px 24px 20px;">
                <p style="margin:0 0 8px 0;font-family:'Lato',Arial,sans-serif;font-size:12px;line-height:16px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${STITCH_TOKENS.bronze};">
                  Cuenta creada con Google
                </p>
                <h1 style="margin:0 0 12px 0;font-family:'Alike',Georgia,'Times New Roman',serif;font-size:28px;line-height:34px;letter-spacing:-0.25px;font-weight:400;color:${STITCH_TOKENS.onSurface};">
                  ${headlineHtml}
                </h1>
                <p style="margin:0 0 24px 0;font-family:'Lato',Arial,sans-serif;font-size:15px;line-height:23px;font-weight:400;color:${STITCH_TOKENS.onSurfaceVariant};">
                  Tu cuenta ya fue creada correctamente con Google. Nos alegra tenerte aquí: desde hoy puedes explorar nuestro catálogo de scrubs médicos y uniformes a la medida, y solicitar cotizaciones cuando lo necesites.
                </p>

                <!-- Acción principal única con ícono -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
                  <tr>
                    <td align="center" style="background-color:${STITCH_TOKENS.navy};border-radius:10px;">
                      <a href="${catalogUrl}" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;box-sizing:border-box;padding:15px 24px;font-family:'Lato',Arial,sans-serif;font-size:15px;line-height:20px;letter-spacing:0.2px;font-weight:700;color:${STITCH_TOKENS.onPrimary};text-decoration:none;text-align:center;">
                        <img src="${iconCheckroom}" alt="" width="18" height="18" style="display:inline-block;width:18px;height:18px;vertical-align:middle;margin-right:8px;border:0;" /><span style="vertical-align:middle;">Explorar catálogo de uniformes</span>
                      </a>
                    </td>
                  </tr>
                </table>

                <!-- Tarjeta tonal de canales de atención por correo -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${STITCH_TOKENS.surfaceContainerLow};border:1px solid ${STITCH_TOKENS.outlineVariant};border-radius:16px;margin:0 0 24px 0;">
                  <tr>
                    <td style="padding:24px;">
                      <h2 style="margin:0 0 4px 0;font-family:'Lato',Arial,sans-serif;font-size:16px;line-height:22px;font-weight:700;color:${STITCH_TOKENS.onSurface};">
                        ¿Necesitas ayuda o una cotización?
                      </h2>
                      <p style="margin:0 0 16px 0;font-family:'Lato',Arial,sans-serif;font-size:13px;line-height:19px;color:${STITCH_TOKENS.onSurfaceVariant};">
                        Escríbenos directamente al área correspondiente:
                      </p>

                      <!-- Clientes y soporte -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom:1px solid ${STITCH_TOKENS.outlineVariant};">
                        <tr>
                          <td width="28" valign="top" style="padding:2px 8px 14px 0;">
                            <img src="${iconSupport}" alt="" width="20" height="20" style="display:block;width:20px;height:20px;border:0;" />
                          </td>
                          <td valign="top" style="padding:0 0 14px 0;">
                            <p style="margin:0 0 4px 0;font-family:'Lato',Arial,sans-serif;font-size:15px;line-height:20px;font-weight:700;color:${STITCH_TOKENS.onSurface};">
                              Clientes y soporte
                            </p>
                            <p style="margin:0 0 4px 0;font-family:'Source Code Pro',Consolas,Monaco,monospace;font-size:14px;line-height:20px;font-weight:600;word-break:break-all;">
                              <a href="mailto:${supportEmail}" style="color:${STITCH_TOKENS.navy};text-decoration:none;">${supportEmail}</a>
                            </p>
                            <p style="margin:0;font-family:'Lato',Arial,sans-serif;font-size:13px;line-height:19px;color:${STITCH_TOKENS.onSurfaceVariant};">
                              Consultas, seguimiento de pedidos y atención al cliente.
                            </p>
                          </td>
                        </tr>
                      </table>

                      <!-- Alianzas y ventas corporativas -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td width="28" valign="top" style="padding:14px 8px 0 0;">
                            <img src="${iconHandshake}" alt="" width="20" height="20" style="display:block;width:20px;height:20px;border:0;" />
                          </td>
                          <td valign="top" style="padding:12px 0 0 0;">
                            <p style="margin:0 0 4px 0;font-family:'Lato',Arial,sans-serif;font-size:15px;line-height:20px;font-weight:700;color:${STITCH_TOKENS.onSurface};">
                              Alianzas y ventas corporativas
                            </p>
                            <p style="margin:0 0 4px 0;font-family:'Source Code Pro',Consolas,Monaco,monospace;font-size:14px;line-height:20px;font-weight:600;word-break:break-all;">
                              <a href="mailto:${businessEmail}" style="color:${STITCH_TOKENS.navy};text-decoration:none;">${businessEmail}</a>
                            </p>
                            <p style="margin:0;font-family:'Lato',Arial,sans-serif;font-size:13px;line-height:19px;color:${STITCH_TOKENS.onSurfaceVariant};">
                              Proveedores, convenios institucionales y cotizaciones empresariales.
                            </p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- Aviso de buzón no monitoreado -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${STITCH_TOKENS.navySoft};border-radius:16px;">
                  <tr>
                    <td width="28" valign="top" style="padding:12px 8px 12px 16px;">
                      <img src="${iconInfo}" alt="" width="20" height="20" style="display:block;width:20px;height:20px;border:0;" />
                    </td>
                    <td valign="top" style="padding:10px 16px 10px 0;">
                      <p style="margin:0;font-family:'Lato',Arial,sans-serif;font-size:13px;line-height:19px;color:${STITCH_TOKENS.onPrimaryContainer};">
                        Este correo electrónico es solo informativo; <strong>${notificationsEmail}</strong> es un canal de envío que no recibe respuestas.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Pie de correo -->
            <tr>
              <td class="stitch-pad" align="center" style="background-color:${STITCH_TOKENS.surfaceContainerLow};border-top:1px solid ${STITCH_TOKENS.outlineVariant};padding:24px 20px;text-align:center;">
                <p style="margin:0 0 8px 0;font-family:'Lato',Arial,sans-serif;font-size:12px;line-height:16px;letter-spacing:0.4px;font-weight:700;color:${STITCH_TOKENS.onSurface};">
                  Confecciones Liss · Taller de Uniformes y Scrubs
                </p>
                <p style="margin:0 0 8px 0;font-family:'Lato',Arial,sans-serif;font-size:13px;line-height:19px;color:${STITCH_TOKENS.onSurfaceVariant};">
                  ${escapeHtml(siteConfig.address.full)} · ${escapeHtml(siteConfig.schedule)}
                </p>
                <p style="margin:0 0 8px 0;font-family:'Lato',Arial,sans-serif;font-size:13px;line-height:19px;color:${STITCH_TOKENS.onSurfaceVariant};">
                  Por favor no respondas a este mensaje. Si necesitas comunicarte con nosotros, escribe a <a href="mailto:${supportEmail}" style="color:${STITCH_TOKENS.navy};text-decoration:underline;">${supportEmail}</a> o consulta <a href="${contactUrl}" style="color:${STITCH_TOKENS.navy};text-decoration:underline;">nuestra página de contacto</a>.
                </p>
                <p style="margin:0;font-family:'Lato',Arial,sans-serif;font-size:12px;line-height:16px;letter-spacing:0.4px;font-weight:700;color:${STITCH_TOKENS.onSurfaceVariant};">
                  © 2026 Confecciones Liss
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
    "CONFECCIONES LISS — San Miguel · Desde 2005",
    "",
    greetingText,
    "",
    "Tu cuenta ya fue creada correctamente con Google. Nos alegra tenerte aquí: desde hoy puedes explorar nuestro catálogo de scrubs médicos y uniformes a la medida, y solicitar cotizaciones cuando lo necesites.",
    `Explorar catálogo de uniformes: ${catalogUrl}`,
    "",
    "¿NECESITAS AYUDA O UNA COTIZACIÓN?",
    `- Clientes y soporte: ${supportEmail} — Consultas, seguimiento de pedidos y atención al cliente.`,
    `- Alianzas y ventas corporativas: ${businessEmail} — Proveedores, convenios institucionales y cotizaciones empresariales.`,
    "",
    `Aviso: ${notificationsEmail} es un canal exclusivo de envío que no recibe respuestas. Escríbenos a ${supportEmail} o ${businessEmail}.`,
    "",
    `Confecciones Liss · Taller de Uniformes y Scrubs`,
    `${siteConfig.address.full} · ${siteConfig.schedule}`,
    `Contacto: ${contactUrl}`,
    "© 2026 Confecciones Liss",
  ].join("\n");

  return { subject, html, text };
}
