/**
 * Fuente única de verdad para los catálogos de Confecciones Liss.
 *
 * ARQUITECTURA DE RUTAS:
 * - Catálogos normales (profundidad 3): /catalogo/[sector]/[producto]
 * - Catálogos universitarios (profundidad 4): /catalogo/universidades/[universidad]/[producto]
 *   Cada universidad es su propio catálogo con su propio `catalog` value en la DB.
 *
 * NOTA: "universitario" NO es un catálogo — es el hub /catalogo/universidades
 * que solo lista las universidades disponibles. Las categorías se crean con
 * el slug de la universidad como catalog (ej: catalog = "univo").
 */

// ── Catálogos normales (profundidad 3) ────────────────────────────────────────
export const CATALOGS_GENERAL = [
  {
    value: "scrubs",
    label: "🩺 Scrubs Médicos",
    icon: "health_and_safety",
    enabledInProduction: true,
  },
  {
    value: "escolar",
    label: "🏫 Uniformes Escolares",
    icon: "domain",
    enabledInProduction: false,
  },
  {
    value: "corporativo",
    label: "💼 Uniformes Corporativos",
    icon: "business_center",
    enabledInProduction: false,
  },
  {
    value: "deportivo",
    label: "⚽ Ropa Deportiva",
    icon: "sports",
    enabledInProduction: false,
  },
  {
    value: "accesorios",
    label: "🧵 Accesorios",
    icon: "medical_services",
    enabledInProduction: false,
  },
  {
    value: "lenceria",
    label: "🌸 Lencería",
    icon: "favorite",
    enabledInProduction: false,
  },
  {
    value: "sublimacion",
    label: "🖨️ Sublimados",
    icon: "print",
    enabledInProduction: false,
  },
  {
    value: "ropa-calzado",
    label: "👗 Ropa y Calzado",
    icon: "checkroom",
    enabledInProduction: false,
  },
  {
    value: "tops",
    label: "👚 Tops y Crop Tops",
    icon: "dry_cleaning",
    enabledInProduction: false,
  },
  {
    value: "limpiapipas",
    label: "🌸 Limpiapipas / Artesanías",
    icon: "eco",
    enabledInProduction: false,
  },
] as const;

// ── Catálogos universitarios (profundidad 4) ──────────────────────────────────
// Cada universidad es su propio catálogo. El campo `catalog` en la tabla
// `categories` debe ser el slug de la universidad (ej: "univo", "ugb").
export const CATALOGS_UNIVERSITY = [
  {
    value: "univo",
    label: "🎓 UNIVO — Universidad de Oriente",
    icon: "school",
    nombre: "Universidad de Oriente",
  },
  {
    value: "ieproes",
    label: "🎓 IEPROES — Inst. Especializado de la Salud",
    icon: "school",
    nombre: "Instituto Especializado de Profesionales de la Salud",
  },
  {
    value: "ugb",
    label: "🎓 UGB — Universidad Gerardo Barrios",
    icon: "school",
    nombre: "Universidad Gerardo Barrios",
  },
  {
    value: "unab",
    label: "🎓 UNAB — Universidad Andrés Bello",
    icon: "school",
    nombre: "Universidad Andrés Bello",
  },
  {
    value: "ues",
    label: "🎓 UES — Universidad de El Salvador",
    icon: "school",
    nombre: "Universidad de El Salvador",
  },
  {
    value: "uma",
    label: "🎓 UMA — Universidad Modular Abierta",
    icon: "school",
    nombre: "Universidad Modular Abierta",
  },
] as const;

// ── Array unificado para el admin (todos los catálogos donde se pueden crear categorías) ──
export const CATALOGS = [...CATALOGS_GENERAL, ...CATALOGS_UNIVERSITY] as const;

// ── Activación por entorno ───────────────────────────────────────────────────
const UNIVERSITY_SLUG_SET = new Set<string>(
  CATALOGS_UNIVERSITY.map((u) => u.value)
);
const GENERAL_ENABLED_IN_PROD = new Set<string>(
  CATALOGS_GENERAL.filter((c) => c.enabledInProduction).map((c) => c.value)
);
const GENERAL_ALL_SET = new Set<string>(CATALOGS_GENERAL.map((c) => c.value));

export function isCatalogSectorEnabled(
  sector: string,
  nodeEnv: string = process.env.NODE_ENV ?? "development"
): boolean {
  const normalized = sector.trim().toLowerCase();
  if (nodeEnv === "production") {
    return (
      normalized === "universitario" || GENERAL_ENABLED_IN_PROD.has(normalized)
    );
  }
  return normalized === "universitario" || GENERAL_ALL_SET.has(normalized);
}

export function getEnabledGeneralCatalogSectors(
  nodeEnv: string = process.env.NODE_ENV ?? "development"
): string[] {
  return CATALOGS_GENERAL.filter(
    (c) => nodeEnv !== "production" || c.enabledInProduction
  ).map((c) => c.value);
}

export function isCatalogProductVisible(
  product: {
    sector?: string | null;
    category?: string | null;
    categories?:
      | { catalog?: string | null }
      | { catalog?: string | null }[]
      | null;
  },
  nodeEnv: string = process.env.NODE_ENV ?? "development"
): boolean {
  if (nodeEnv !== "production") return true;

  const catObj = Array.isArray(product.categories)
    ? product.categories[0]
    : product.categories;

  if (
    product.sector?.trim().toLowerCase() === "universitario" ||
    (catObj?.catalog &&
      UNIVERSITY_SLUG_SET.has(catObj.catalog.toLowerCase())) ||
    (product.sector && UNIVERSITY_SLUG_SET.has(product.sector.toLowerCase()))
  ) {
    return true;
  }

  if (product.category) {
    const catLower = product.category.toLowerCase();
    for (const univ of UNIVERSITY_SLUG_SET) {
      if (catLower.split("-").includes(univ) || catLower.includes(univ)) {
        return true;
      }
    }
  }

  const sector = (
    product.sector ??
    catObj?.catalog ??
    product.category?.split("-")[0] ??
    "scrubs"
  ).toLowerCase();

  return isCatalogSectorEnabled(sector, nodeEnv);
}
