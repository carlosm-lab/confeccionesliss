// ──────────────────────────────────────────────────────────────
// UTILIDADES DE SUPABASE STORAGE
// ──────────────────────────────────────────────────────────────
// Funciones auxiliares para trabajar con archivos en el bucket
// `product-images` de Supabase Storage.
// ──────────────────────────────────────────────────────────────
import { logger } from "./logger";

const SUPABASE_PRODUCT_IMAGES_PREFIX =
  "/storage/v1/object/public/product-images/";
const BRANDED_HOSTS = new Set([
  "www.confeccionesliss.com",
  "confeccionesliss.com",
]);
const URI_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;

function stripQueryAndHash(value: string): string {
  return value.split("#")[0]?.split("?")[0] ?? "";
}

function getRawPathnameFromHttpUrl(trimmedUrl: string): string {
  const schemeEnd = trimmedUrl.indexOf("://");
  if (schemeEnd === -1) return "";
  const pathStart = trimmedUrl.indexOf("/", schemeEnd + 3);
  if (pathStart === -1) return "/";
  const afterHost = trimmedUrl.slice(pathStart);
  return `/${stripQueryAndHash(afterHost).replace(/^\/+/, "")}`;
}

function hasUnsafeStorageSegments(relPath: string): boolean {
  if (!relPath || relPath.includes("\\")) {
    return true;
  }
  const hasDotSegment = (value: string) =>
    value.split("/").some((seg) => seg === "." || seg === "..");
  if (hasDotSegment(relPath)) {
    return true;
  }
  try {
    const decoded = decodeURIComponent(relPath);
    if (decoded.includes("\\") || hasDotSegment(decoded)) {
      return true;
    }
  } catch {
    // Ignore literal '%' that is not valid percent-encoding
  }
  return false;
}

/**
 * Extrae el nombre/ruta de archivo de almacenamiento de una URL de Supabase Storage
 * (`product-images`) o de una ruta/URL propia de marca (`/media/<path>`).
 * Retorna null si la URL no corresponde al storage de productos o es inválida.
 */
export function extractStorageFilename(
  urlStr: string | null | undefined
): string | null {
  if (!urlStr || typeof urlStr !== "string") return null;
  const trimmed = urlStr.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("data:") || lower.startsWith("blob:")) {
    return null;
  }

  if (trimmed.startsWith("/media/")) {
    const clean = stripQueryAndHash(trimmed.slice("/media/".length)).replace(
      /^\/+/,
      ""
    );
    if (!clean || hasUnsafeStorageSegments(clean)) return null;
    return clean;
  }

  if (trimmed.startsWith("/")) {
    return null;
  }

  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);

      const envSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      let isSupabaseHost = parsed.hostname.endsWith(".supabase.co");
      if (!isSupabaseHost && envSupabaseUrl) {
        try {
          isSupabaseHost = new URL(envSupabaseUrl).origin === parsed.origin;
        } catch {
          // Ignorar URL de entorno inválida
        }
      }

      if (isSupabaseHost) {
        const rawPath = getRawPathnameFromHttpUrl(trimmed);
        if (
          rawPath.startsWith(SUPABASE_PRODUCT_IMAGES_PREFIX) &&
          hasUnsafeStorageSegments(rawPath)
        ) {
          return null;
        }
        if (parsed.pathname.startsWith(SUPABASE_PRODUCT_IMAGES_PREFIX)) {
          const rel = parsed.pathname
            .slice(SUPABASE_PRODUCT_IMAGES_PREFIX.length)
            .replace(/^\/+/, "");
          if (!rel || hasUnsafeStorageSegments(rel)) return null;
          return rel;
        }
        return null;
      }

      let isBrandedHost = BRANDED_HOSTS.has(parsed.hostname);
      const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
      if (!isBrandedHost && envSiteUrl) {
        try {
          isBrandedHost = new URL(envSiteUrl).origin === parsed.origin;
        } catch {
          // Ignorar URL de entorno inválida
        }
      }

      if (isBrandedHost) {
        const rawPath = getRawPathnameFromHttpUrl(trimmed);
        if (
          rawPath.startsWith("/media/") &&
          hasUnsafeStorageSegments(rawPath)
        ) {
          return null;
        }
        if (parsed.pathname.startsWith("/media/")) {
          const rel = parsed.pathname
            .slice("/media/".length)
            .replace(/^\/+/, "");
          if (!rel || hasUnsafeStorageSegments(rel)) return null;
          return rel;
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  if (URI_SCHEME_RE.test(trimmed)) {
    return null;
  }

  // Ruta relativa almacenada en BD (ej. "archivo.webp" o "product-images/archivo.webp")
  const cleanRelative = stripQueryAndHash(
    trimmed.startsWith("product-images/")
      ? trimmed.slice("product-images/".length)
      : trimmed
  ).replace(/^\/+/, "");
  if (!cleanRelative || hasUnsafeStorageSegments(cleanRelative)) return null;
  return cleanRelative;
}

interface ProductWithImages {
  image_path?: string | null;
  images?: string[];
}

/**
 * Recoge todos los filenames de storage de un producto.
 */
export function collectProductImageFiles(product: ProductWithImages): string[] {
  const files: string[] = [];
  if (product.image_path) {
    const fn = extractStorageFilename(product.image_path);
    if (fn) files.push(fn);
  }
  if (product.images && Array.isArray(product.images)) {
    product.images.forEach((img) => {
      const fn = extractStorageFilename(img);
      if (fn) files.push(fn);
    });
  }
  return files;
}

const safeLocalStorage = {
  setItem: (key: string, value: string): boolean => {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      logger.error(`Error saving to localStorage (Key: ${key}):`, error);
      return false;
    }
  },
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      logger.error(`Error reading from localStorage (Key: ${key}):`, error);
      return null;
    }
  },
  removeItem: (key: string): boolean => {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      logger.error(`Error removing from localStorage (Key: ${key}):`, error);
      return false;
    }
  },
};
