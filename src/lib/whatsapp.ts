// ──────────────────────────────────────────────────────────────
// GENERADOR DE URLS DE WHATSAPP — Confecciones Liss
// ──────────────────────────────────────────────────────────────
// Transforma el carrito en un mensaje legible para WhatsApp.
//
// Los mensajes de WhatsApp vía URL (wa.me) tienen un límite
// práctico de ~2000 caracteres. Si el carrito tiene muchos
// productos, el truncamiento inteligente acorta el mensaje.
// ──────────────────────────────────────────────────────────────
import { clientEnv } from "@/lib/clientEnv";

const MAX_MESSAGE_LENGTH = 1800;

/**
 * Sanitiza texto libre para mensajes de WhatsApp.
 * Elimina bytes de control peligrosos, normaliza espacios/saltos excesivos y recorta a maxLength.
 */
export function sanitizeWhatsAppText(input: unknown, maxLength = 500): string {
  if (input === null || input === undefined) return "";
  const limit =
    Number.isFinite(maxLength) && maxLength > 0 ? Math.floor(maxLength) : 500;
  const raw = typeof input === "string" ? input : String(input);
  return raw
    .replace(/\r\n?|\u2028|\u2029/g, "\n")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, limit)
    .trim();
}

/**
 * Valida y sanitiza URLs incluidas en mensajes de WhatsApp.
 * Solo permite URLs http:/https: válidas sin credenciales ni caracteres de control.
 */
export function sanitizeWhatsAppUrlField(
  url: string | null | undefined
): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || /[\x00-\x1F\x7F]/.test(trimmed)) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    if (parsed.username || parsed.password) {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

/**
 * Construye la URL wa.me con el mensaje del pedido.
 * Aplica truncamiento inteligente si supera el límite.
 *
 * @param phone - Número de teléfono del vendedor (con código de país)
 * @param rawMessage - Mensaje ya generado (server-side o local)
 * @returns { url, usedFallback, isMobile }
 */
export function buildWhatsAppUrl(
  phone: string | undefined | null,
  rawMessage: string | null | undefined
): { url: string; usedFallback: boolean; isMobile: boolean } {
  const fallbackPhone = clientEnv.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const requestedDigits = phone ? phone.toString().replace(/\D/g, "") : "";
  const fallbackDigits = (fallbackPhone ?? "").toString().replace(/\D/g, "");
  const formattedPhone = requestedDigits || fallbackDigits || "50373317181";
  const encodedPhone = encodeURIComponent(formattedPhone);

  const fallbackMessage =
    "¡Hola! He realizado un pedido extenso en la tienda, me gustaría revisarlo contigo. Mi carrito está guardado en el sistema.";

  const sanitizedRawMessage = rawMessage
    ? rawMessage.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim()
    : "";
  let messageToSend = sanitizedRawMessage || fallbackMessage;
  let usedFallback = !sanitizedRawMessage;

  // ── Truncamiento de seguridad ──────────────────────────────
  if (messageToSend.length > MAX_MESSAGE_LENGTH) {
    usedFallback = true;
    messageToSend =
      messageToSend.substring(0, MAX_MESSAGE_LENGTH) +
      "\n\n... [El pedido es más extenso, el resto se omitió para poder enviarlo. Por favor revisa tu carrito en la tienda].";
  }

  const encodedMessage = encodeURIComponent(messageToSend);

  let isMobile = false;
  if (typeof navigator !== "undefined") {
    isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  }

  const url = isMobile
    ? `whatsapp://send?phone=${encodedPhone}&text=${encodedMessage}`
    : `https://web.whatsapp.com/send?phone=${encodedPhone}&text=${encodedMessage}`;

  return { url, usedFallback, isMobile };
}

// ──────────────────────────────────────────────────────────────
// GENERADOR DE MENSAJES DE COTIZACIÓN
// Para el botón "Cotizar" en la vista de producto.
// ──────────────────────────────────────────────────────────────

interface QuoteMessageOptions {
  /** Nombre del producto */
  productName: string;
  /** Sector/catálogo: scrubs | universitario | escolar | corporativo | etc. */
  sector: string;
  /** Categoría específica del producto (ej: "UNIVO" para universitario) */
  category?: string | null;
  /** Talla seleccionada por el usuario */
  selectedSize?: string | null;
  /** Nota de personalización ingresada por el usuario */
  customNote?: string;
  /** Departamento de envío seleccionado */
  department?: string | null;
  /** Municipio de envío seleccionado */
  municipality?: string | null;
  /** Tipo de entrega seleccionado */
  deliveryType?: "taller" | "punto_medio" | "domicilio" | null;
  /** URL completa del producto */
  productUrl: string;
}

/**
 * Genera un mensaje natural para cotizar un producto por WhatsApp.
 * El mensaje varía según el catálogo y la información seleccionada.
 */
function buildQuoteMessage(opts: QuoteMessageOptions): string {
  const {
    productName,
    sector,
    category,
    selectedSize,
    customNote,
    department,
    municipality,
    deliveryType,
    productUrl,
  } = opts;

  const safeProductName = sanitizeWhatsAppText(productName, 160) || "Producto";
  const safeCategory = sanitizeWhatsAppText(category, 100);
  const safeSize = sanitizeWhatsAppText(selectedSize, 60);
  const safeCustomNote = sanitizeWhatsAppText(customNote, 500);
  const safeDepartment = sanitizeWhatsAppText(department, 100);
  const safeMunicipality = sanitizeWhatsAppText(municipality, 100);
  const safeProductUrl = sanitizeWhatsAppUrlField(productUrl);

  // ── Saludo y cuerpo principal según catálogo ──────────────────
  let intro = "";
  if (sector === "universitario" && safeCategory) {
    intro = `Hola, me gustaría pedir el uniforme de *${safeCategory}* — *${safeProductName}*. ¿Me pueden dar más información?`;
  } else if (sector === "universitario") {
    intro = `Hola, me gustaría pedir este uniforme universitario — *${safeProductName}*. ¿Me pueden dar más información?`;
  } else if (sector === "scrubs") {
    intro = `Hola, me gustaría pedir este uniforme médico — *${safeProductName}*. ¿Me pueden dar más información?`;
  } else if (sector === "escolar") {
    intro = `Hola, me gustaría pedir este uniforme escolar — *${safeProductName}*. ¿Me pueden dar más información?`;
  } else if (sector === "corporativo") {
    intro = `Hola, me gustaría pedir este uniforme corporativo — *${safeProductName}*. ¿Me pueden dar más información?`;
  } else {
    intro = `Hola, me gustaría hacer un pedido — *${safeProductName}*. ¿Me pueden dar más información?`;
  }

  const lines: string[] = [intro];

  // ── Talla ────────────────────────────────────────────────────
  if (safeSize) {
    if (safeSize === "A la medida") {
      lines.push(
        "Me interesa que sea *a la medida*, así que luego les comparto mis medidas exactas."
      );
    } else {
      lines.push(`La talla que me interesa es la *${safeSize}*.`);
    }
  }

  // ── Nota de personalización ──────────────────────────────────
  if (safeCustomNote) {
    lines.push(`Además, tengo esta nota especial: _"${safeCustomNote}"_`);
  }

  // ── Información de envío ─────────────────────────────────────
  if (deliveryType === "taller") {
    lines.push("Prefiero *recoger el pedido en el taller* en San Miguel.");
  } else if (deliveryType === "punto_medio") {
    lines.push(
      "Me gustaría coordinar un *punto de entrega acordado* en San Miguel."
    );
  } else if (deliveryType === "domicilio" && safeDepartment) {
    const locationStr = safeMunicipality
      ? `${safeMunicipality}, ${safeDepartment}`
      : safeDepartment;
    lines.push(`Necesito *envío a domicilio* a ${locationStr}.`);
  }

  // ── Enlace del producto ──────────────────────────────────────
  if (safeProductUrl) {
    lines.push(`\nAquí el enlace del producto:\n${safeProductUrl}`);
  }

  return lines.join("\n\n");
}

/**
 * Genera la URL de WhatsApp para cotizar un producto.
 * Combina buildQuoteMessage + buildWhatsAppUrl.
 */
export function buildQuoteUrl(
  opts: QuoteMessageOptions,
  phone?: string
): string {
  const message = buildQuoteMessage(opts);
  const { url } = buildWhatsAppUrl(
    phone ?? clientEnv.NEXT_PUBLIC_WHATSAPP_NUMBER,
    message
  );
  return url;
}

// ──────────────────────────────────────────────────────────────
// GENERADOR DE MENSAJES DE CARRITO (FALLBACK CLIENT-SIDE)
// ──────────────────────────────────────────────────────────────

interface CartMessageItem {
  product: {
    name: string;
    price: number;
  };
  quantity: number;
  color?: string | null;
  note?: string | null;
  productSize?: string | null;
}

interface CartMessageShippingInfo {
  /** Tipo de entrega seleccionado por el usuario */
  deliveryMethod?: "taller" | "punto_medio" | "domicilio" | null;
  department?: string | null;
  municipality?: string | null;
  cost?: number;
  label?: string | null;
  // ── Datos del destinatario ──
  recipientName?: string | null;
  recipientPhone?: string | null;
  alternatePhone?: string | null;
  // ── Dirección completa (solo para domicilio) ──
  addressColonia?: string | null;
  addressStreet?: string | null;
  addressPolygon?: string | null;
  addressNumber?: string | null;
  addressReference?: string | null;
}

interface CartMessageOptions {
  items: CartMessageItem[];
  shippingInfo?: CartMessageShippingInfo | null;
  /** URL de la página donde se originó el pedido (para incluir enlace en el mensaje) */
  originUrl?: string | null;
}

/**
 * Genera el mensaje formateado del carrito en cliente como alternativa de alta disponibilidad
 * cuando la RPC server-side de Supabase no está accesible o falla por incompatibilidad de esquema.
 */
export function buildCartWhatsAppMessage(opts: CartMessageOptions): string {
  const { items, shippingInfo, originUrl } = opts;
  if (!items || items.length === 0) return "";

  const lines: string[] = ["\uD83D\uDED2 *NUEVO PEDIDO — Confecciones Liss*"];
  let subtotal = 0;

  // ── Productos ────────────────────────────────────────────────────────────
  lines.push("\n*Productos:*");
  items.forEach((item) => {
    const unitPrice =
      Number.isFinite(item.product.price) && item.product.price >= 0
        ? item.product.price
        : 0;
    const qty =
      Number.isFinite(item.quantity) && item.quantity > 0
        ? Math.floor(item.quantity)
        : 1;
    const itemTotal = unitPrice * qty;
    subtotal += itemTotal;

    const safeName = sanitizeWhatsAppText(item.product.name, 160) || "Producto";
    const safeSize = sanitizeWhatsAppText(item.productSize, 60);
    const safeColor = sanitizeWhatsAppText(item.color, 60);
    const safeNote = sanitizeWhatsAppText(item.note, 300);

    let line = `\u2022 ${qty}x *${safeName}* ($${unitPrice.toFixed(2)} c/u)`;
    const details: string[] = [];
    if (safeSize) details.push(`Talla: ${safeSize}`);
    if (safeColor) details.push(`Color: ${safeColor}`);
    if (safeNote) details.push(`Nota: ${safeNote}`);

    if (details.length > 0) {
      line += `\n  _${details.join(" \u00b7 ")}_`;
    }
    lines.push(line);
  });

  // ── Totales ─────────────────────────────────────────────────────────────
  lines.push("");
  lines.push(`Subtotal: $${subtotal.toFixed(2)}`);

  const shippingCost =
    Number.isFinite(shippingInfo?.cost) && (shippingInfo?.cost ?? 0) >= 0
      ? shippingInfo!.cost!
      : 0;
  const deliveryMethod = shippingInfo?.deliveryMethod;

  const safeDepartment = sanitizeWhatsAppText(shippingInfo?.department, 100);
  const safeMunicipality = sanitizeWhatsAppText(
    shippingInfo?.municipality,
    100
  );
  const safeLabel = sanitizeWhatsAppText(shippingInfo?.label, 120);
  const safeRecipientName = sanitizeWhatsAppText(
    shippingInfo?.recipientName,
    120
  );
  const safeRecipientPhone = sanitizeWhatsAppText(
    shippingInfo?.recipientPhone,
    30
  );
  const safeAlternatePhone = sanitizeWhatsAppText(
    shippingInfo?.alternatePhone,
    30
  );
  const safeColonia = sanitizeWhatsAppText(shippingInfo?.addressColonia, 150);
  const safeStreet = sanitizeWhatsAppText(shippingInfo?.addressStreet, 150);
  const safePolygon = sanitizeWhatsAppText(shippingInfo?.addressPolygon, 80);
  const safeNumber = sanitizeWhatsAppText(shippingInfo?.addressNumber, 60);
  const safeReference = sanitizeWhatsAppText(
    shippingInfo?.addressReference,
    300
  );

  // Línea de costo de envío adaptada al método
  if (deliveryMethod === "taller") {
    lines.push(
      `Entrega (Retiro en taller — San Miguel): $${shippingCost.toFixed(2)}`
    );
  } else if (deliveryMethod === "punto_medio") {
    lines.push(
      `Entrega (Punto de entrega acordado — San Miguel): $${shippingCost.toFixed(2)}`
    );
  } else if (safeDepartment) {
    const loc = safeMunicipality
      ? `${safeMunicipality}, ${safeDepartment}`
      : safeDepartment;
    lines.push(`Envío a domicilio (${loc}): $${shippingCost.toFixed(2)}`);
  } else if (safeLabel) {
    lines.push(`Envío (${safeLabel}): $${shippingCost.toFixed(2)}`);
  }

  const total = subtotal + shippingCost;
  lines.push(`*Total a pagar: $${total.toFixed(2)}*`);

  // ── Datos del cliente / destinatario ───────────────────────────────────────
  // Solo se imprime si hay al menos nombre o teléfono ingresado.
  const hasRecipientData = Boolean(safeRecipientName || safeRecipientPhone);

  if (hasRecipientData) {
    lines.push("");
    // La etiqueta cambia según el método de entrega
    const recipientHeader =
      deliveryMethod === "domicilio"
        ? "\uD83D\uDC64 *Datos del destinatario:*"
        : "\uD83D\uDC64 *Datos del cliente:*";
    lines.push(recipientHeader);

    if (safeRecipientName) {
      lines.push(`\u2022 Nombre: ${safeRecipientName}`);
    }
    if (safeRecipientPhone) {
      lines.push(`\u2022 Tel\u00e9fono: ${safeRecipientPhone}`);
    }
    if (safeAlternatePhone) {
      lines.push(`\u2022 Contacto alterno: ${safeAlternatePhone}`);
    }
  }

  // ── Método de entrega / Dirección ────────────────────────────────────────
  // Bloque SOLO para domicilio: muestra la dirección completa.
  // Para taller/punto_medio: solo un aviso contextual, sin datos de dirección vacíos.
  if (deliveryMethod === "taller") {
    lines.push("");
    lines.push("\uD83C\uDFEA *Método de entrega: Retiro en taller*");
    lines.push(
      "\u2022 El cliente retirará el pedido directamente en nuestro taller en San Miguel."
    );
  } else if (deliveryMethod === "punto_medio") {
    lines.push("");
    lines.push("\uD83E\uDD1D *Método de entrega: Punto Medio (Finde)*");
    lines.push(
      "\u2022 Se acordará un punto de entrega en San Miguel con el cliente."
    );
  } else if (
    deliveryMethod === "domicilio" ||
    (!deliveryMethod && (safeColonia || safeStreet || safeDepartment))
  ) {
    // Entrega a domicilio — mostrar dirección solo si hay campos no vacíos
    const hasAddressData = Boolean(safeDepartment || safeColonia || safeStreet);

    if (hasAddressData) {
      lines.push("");
      lines.push("\uD83D\uDCCD *Direcci\u00f3n de entrega:*");
      if (safeDepartment) {
        const loc = safeMunicipality
          ? `${safeMunicipality}, ${safeDepartment}`
          : safeDepartment;
        lines.push(`\u2022 Departamento/Municipio: ${loc}`);
      }
      if (safeColonia) {
        lines.push(`\u2022 Colonia/Residencial: ${safeColonia}`);
      }
      if (safeStreet) {
        lines.push(`\u2022 Calle/Avenida: ${safeStreet}`);
      }
      if (safePolygon) {
        lines.push(`\u2022 Pol\u00edgono: ${safePolygon}`);
      }
      if (safeNumber) {
        lines.push(`\u2022 N\u00famero de casa/apartamento: ${safeNumber}`);
      }
      if (safeReference) {
        lines.push(`\u2022 Punto de referencia: _"${safeReference}"_`);
      }
    }
  }

  // ── Enlace origen (si aplica) ─────────────────────────────────────────────
  const safeOriginUrl = sanitizeWhatsAppUrlField(originUrl);
  if (safeOriginUrl) {
    lines.push("");
    lines.push(`\uD83D\uDD17 Ver tienda: ${safeOriginUrl}`);
  }

  return lines.join("\n");
}
