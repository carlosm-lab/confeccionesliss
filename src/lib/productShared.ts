// ──────────────────────────────────────────────────────────────
// PRODUCT SHARED UTILITIES — Confecciones Liss
// ──────────────────────────────────────────────────────────────
// Utilidades síncronas y definiciones de tipos para productos.
// Seguro para importar tanto en Server como en Client Components
// ya que NO tiene dependencias de Supabase, @/env (zod), ni next/cache.
// ──────────────────────────────────────────────────────────────

/** Producto tal como viene de la tabla `products` de Supabase */
export interface DbProduct {
  id: string;
  name: string;
  description: string | null;
  short_description: string | null;
  price: number;
  old_price: number | null;
  offer_ends_at: string | null;
  offer_starts_at: string | null;
  offer_type: string | null;
  category: string | null;
  category_id: string | null;
  tags: string[] | null;
  image_path: string | null;
  images: string[] | null;
  is_active: boolean;
  slug: string | null;
  sector: string | null;
  tallas: string[] | null;
  colores: { name: string; hex: string }[] | null;
  colores_label: string | null;
  material: string | null;
  caracteristicas: string[] | null;
  created_at: string | null;
  updated_at: string | null;
  price_by_size: Record<string, number> | null;
  offer_by_size: Record<string, number> | null;
  categories?: { name: string; catalog: string } | null;
  offer_terms?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  seo_robots?: string | null;
  seo_publisher?: string | null;
  base_price?: number | null;
  ocasion?: string[] | null;
  dimensiones?: string | null;
  cantidad_minima?: number | null;
  envio_nacional?: boolean | null;
  solo_san_miguel?: boolean | null;
  is_featured?: boolean;
}

/** Categoría tal como viene de la tabla `categories` de Supabase */
export interface DbCategory {
  id: string;
  name: string;
  slug: string;
  catalog: string | null;
}

const BRAND_SITE_URL = "https://www.confeccionesliss.com";
const SUPABASE_PRODUCT_IMAGES_PREFIX =
  "/storage/v1/object/public/product-images/";
const BRANDED_MEDIA_HOSTS = new Set([
  "www.confeccionesliss.com",
  "confeccionesliss.com",
]);
const URI_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;

function getCanonicalSupabaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://cvbdqsxjfrbwovzpydng.supabase.co"
  );
}

function isSupabaseOriginUrl(parsed: URL): boolean {
  if (parsed.hostname.endsWith(".supabase.co")) {
    return true;
  }
  const envSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!envSupabaseUrl) {
    return false;
  }
  try {
    return new URL(envSupabaseUrl).origin === parsed.origin;
  } catch {
    return false;
  }
}

function isBrandedMediaHostUrl(parsed: URL): boolean {
  if (BRANDED_MEDIA_HOSTS.has(parsed.hostname)) {
    return true;
  }
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!envSiteUrl) {
    return false;
  }
  try {
    return new URL(envSiteUrl).origin === parsed.origin;
  } catch {
    return false;
  }
}

function getRawPathnameFromHttpUrl(trimmedUrl: string): string {
  const schemeEnd = trimmedUrl.indexOf("://");
  if (schemeEnd === -1) return "";
  const pathStart = trimmedUrl.indexOf("/", schemeEnd + 3);
  if (pathStart === -1) return "/";
  const afterHost = trimmedUrl.slice(pathStart);
  const { cleanPath } = extractRelativeAndSuffix(afterHost);
  return `/${cleanPath}`;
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

function extractRelativeAndSuffix(rawAfterPrefix: string): {
  cleanPath: string;
  search: string;
} {
  const queryIdx = rawAfterPrefix.indexOf("?");
  const hashIdx = rawAfterPrefix.indexOf("#");
  const cutIdx =
    queryIdx === -1
      ? hashIdx
      : hashIdx === -1
        ? queryIdx
        : Math.min(queryIdx, hashIdx);

  const rawPath =
    cutIdx === -1 ? rawAfterPrefix : rawAfterPrefix.slice(0, cutIdx);
  const cleanPath = rawPath.replace(/^\/+/, "");

  let search = "";
  if (queryIdx !== -1 && (hashIdx === -1 || queryIdx < hashIdx)) {
    search =
      hashIdx === -1
        ? rawAfterPrefix.slice(queryIdx)
        : rawAfterPrefix.slice(queryIdx, hashIdx);
  }

  return { cleanPath, search };
}

/**
 * Convierte cualquier ruta de imagen (relativa, absoluta o de Supabase Storage)
 * a una URL completa y accesible para el navegador.
 */
export function resolveImageUrl(url: string | null | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const lower = trimmed.toLowerCase();

  // 1. URL HTTP/HTTPS completa
  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      const rawPath = getRawPathnameFromHttpUrl(trimmed);
      if (isBrandedMediaHostUrl(parsed)) {
        if (
          rawPath.startsWith("/media/") &&
          hasUnsafeStorageSegments(rawPath)
        ) {
          return "";
        }
        if (parsed.pathname === "/media") {
          return "";
        }
        if (parsed.pathname.startsWith("/media/")) {
          const cleanPath = parsed.pathname
            .slice("/media/".length)
            .replace(/^\/+/, "");
          if (!cleanPath || hasUnsafeStorageSegments(cleanPath)) {
            return "";
          }
          return `${getCanonicalSupabaseUrl()}/storage/v1/object/public/product-images/${cleanPath}${parsed.search}`;
        }
      }
    } catch {
      return "";
    }
    return trimmed;
  }

  // 2. Data URL o Blob
  if (lower.startsWith("data:") || lower.startsWith("blob:")) {
    return trimmed;
  }

  // 3. Ruta relativa local que empieza por /
  if (trimmed.startsWith("/")) {
    if (
      trimmed.startsWith("//") ||
      trimmed.startsWith("/\\") ||
      trimmed.includes("\\")
    ) {
      return "";
    }
    if (trimmed === "/media") {
      return "";
    }
    if (trimmed.startsWith("/media/")) {
      const { cleanPath, search } = extractRelativeAndSuffix(
        trimmed.slice("/media/".length)
      );
      if (!cleanPath || hasUnsafeStorageSegments(cleanPath)) {
        return "";
      }
      return `${getCanonicalSupabaseUrl()}/storage/v1/object/public/product-images/${cleanPath}${search}`;
    }
    return trimmed;
  }

  // Rechazar otros esquemas URI peligrosos o no soportados (javascript:, ftp:, etc.)
  if (URI_SCHEME_RE.test(trimmed)) {
    return "";
  }

  // 4. Ruta relativa almacenada en Supabase Storage (bucket `product-images`)
  const rawAfterBucket = trimmed.startsWith("product-images/")
    ? trimmed.slice("product-images/".length)
    : trimmed;
  const { cleanPath, search } = extractRelativeAndSuffix(rawAfterBucket);
  if (!cleanPath || hasUnsafeStorageSegments(cleanPath)) {
    return "";
  }

  return `${getCanonicalSupabaseUrl()}/storage/v1/object/public/product-images/${cleanPath}${search}`;
}

/**
 * Convierte una URL o ruta del bucket público `product-images` de Supabase
 * en la ruta propia de marca `/media/<cleanPath>`.
 * Mantiene sin cambios rutas locales (`/images/...`), URLs externas no-Supabase,
 * `data:` y `blob:`.
 */
export function toBrandedMediaPath(url: string | null | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const lower = trimmed.toLowerCase();

  if (lower.startsWith("data:") || lower.startsWith("blob:")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    if (
      trimmed.startsWith("//") ||
      trimmed.startsWith("/\\") ||
      trimmed.includes("\\")
    ) {
      return "";
    }
    if (trimmed === "/media") {
      return "";
    }
    if (trimmed.startsWith("/media/")) {
      const { cleanPath, search } = extractRelativeAndSuffix(
        trimmed.slice("/media/".length)
      );
      if (!cleanPath || hasUnsafeStorageSegments(cleanPath)) {
        return "";
      }
      return `/media/${cleanPath}${search}`;
    }
    return trimmed;
  }

  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      const rawPath = getRawPathnameFromHttpUrl(trimmed);

      if (
        isSupabaseOriginUrl(parsed) &&
        (rawPath.startsWith(SUPABASE_PRODUCT_IMAGES_PREFIX) ||
          parsed.pathname.startsWith(SUPABASE_PRODUCT_IMAGES_PREFIX))
      ) {
        if (hasUnsafeStorageSegments(rawPath)) {
          return "";
        }
        const cleanPath = parsed.pathname
          .slice(SUPABASE_PRODUCT_IMAGES_PREFIX.length)
          .replace(/^\/+/, "");
        if (!cleanPath || hasUnsafeStorageSegments(cleanPath)) {
          return "";
        }
        return `/media/${cleanPath}${parsed.search}`;
      }

      if (isBrandedMediaHostUrl(parsed)) {
        if (
          rawPath.startsWith("/media/") &&
          hasUnsafeStorageSegments(rawPath)
        ) {
          return "";
        }
        if (parsed.pathname === "/media") {
          return "";
        }
        if (parsed.pathname.startsWith("/media/")) {
          const cleanPath = parsed.pathname
            .slice("/media/".length)
            .replace(/^\/+/, "");
          if (!cleanPath || hasUnsafeStorageSegments(cleanPath)) {
            return "";
          }
          return `/media/${cleanPath}${parsed.search}`;
        }
      }
    } catch {
      return "";
    }
    return trimmed;
  }

  if (URI_SCHEME_RE.test(trimmed)) {
    return "";
  }

  const rawAfterBucket = trimmed.startsWith("product-images/")
    ? trimmed.slice("product-images/".length)
    : trimmed;
  const { cleanPath, search } = extractRelativeAndSuffix(rawAfterBucket);
  if (!cleanPath || hasUnsafeStorageSegments(cleanPath)) {
    return "";
  }

  return `/media/${cleanPath}${search}`;
}

/**
 * Convierte una URL o ruta de imagen de producto en la URL absoluta de marca
 * `https://www.confeccionesliss.com/media/<cleanPath>` (o absoluta bajo el dominio propio
 * si es un asset local `/images/...`).
 */
export function toBrandedMediaUrl(url: string | null | undefined): string {
  const brandedPath = toBrandedMediaPath(url);
  if (!brandedPath) return "";
  if (brandedPath.startsWith("/") && !brandedPath.startsWith("//")) {
    return `${BRAND_SITE_URL}${brandedPath}`;
  }
  return brandedPath;
}

/**
 * Obtiene la URL de la imagen principal de un producto.
 */
export function getProductMainImage(
  product: Pick<DbProduct, "images" | "image_path">
): string {
  const firstValidImage = Array.isArray(product.images)
    ? product.images.find(
        (img): img is string => typeof img === "string" && img.trim().length > 0
      )
    : undefined;
  const raw = firstValidImage ?? product.image_path ?? null;
  return resolveImageUrl(raw);
}

/**
 * Determina si un producto tiene una oferta activa.
 */
export function isProductOnSale(product: DbProduct): boolean {
  const hasOfferBySize =
    product.offer_by_size && Object.keys(product.offer_by_size).length > 0;
  const hasGlobalOldPrice =
    product.old_price && product.old_price > product.price;
  if (!hasOfferBySize && !hasGlobalOldPrice) return false;

  const now = new Date();
  if (product.offer_starts_at && new Date(product.offer_starts_at) > now)
    return false;
  if (product.offer_ends_at && new Date(product.offer_ends_at) <= now)
    return false;
  return true;
}

/**
 * Obtiene el sector de un producto, con fallbacks.
 */
export function getProductSector(product: DbProduct): string {
  return (
    product.sector ??
    product.categories?.catalog ??
    product.category?.split("-")[0] ??
    "scrubs"
  );
}

const VALID_UNIVERSITY_SLUGS = new Set([
  "univo",
  "ieproes",
  "ugb",
  "unab",
  "ues",
  "uma",
]);

/**
 * Obtiene el slug de la universidad asociada al producto, si aplica.
 */
export function getProductUniversity(
  product: Pick<DbProduct, "category" | "categories" | "sector">
): string | null {
  // 1. Check categories relation (handle both object and array response formats from PostgREST)
  const catObj = Array.isArray(product.categories)
    ? product.categories[0]
    : product.categories;

  if (
    catObj?.catalog &&
    VALID_UNIVERSITY_SLUGS.has(catObj.catalog.toLowerCase())
  ) {
    return catObj.catalog.toLowerCase();
  }

  // 2. Check category string for any university slug segment (e.g., "univo-medicina", "medicina-univo")
  if (product.category) {
    const catLower = product.category.toLowerCase();
    for (const univ of VALID_UNIVERSITY_SLUGS) {
      if (catLower.split("-").includes(univ) || catLower.includes(univ)) {
        return univ;
      }
    }
  }

  // 3. Check sector string if it directly specifies a university slug
  if (
    product.sector &&
    VALID_UNIVERSITY_SLUGS.has(product.sector.toLowerCase())
  ) {
    return product.sector.toLowerCase();
  }

  return null;
}

/**
 * Resuelve la URL del detalle de un producto.
 */
export function getProductUrl(
  product: Pick<DbProduct, "id" | "slug" | "sector" | "category" | "categories">
): string {
  const sector = getProductSector(product as DbProduct);

  let slug = product.slug ?? product.id;
  if (slug.includes("/")) {
    slug = slug.split("/").pop() || slug;
  }

  const universitySlug = getProductUniversity(product);
  if (sector === "universitario" || universitySlug) {
    return `/catalogo/universidades/${universitySlug ?? "univo"}/${slug}`;
  }
  return `/catalogo/${sector}/${slug}`;
}
