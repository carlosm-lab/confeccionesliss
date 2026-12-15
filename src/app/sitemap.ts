import { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { env } from "@/env";
import { getAllProductsForSitemap } from "@/lib/catalogService";
import { toBrandedMediaUrl } from "@/lib/productShared";
import { CATEGORIES } from "@/data/categories";
import { SERVICE_PAGES } from "@/data/services";
import type { Sector } from "@/data/types";
import { logger } from "@/lib/logger";
import { isCatalogSectorEnabled } from "@/config/catalogs";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // If in Home-Only mode (production initial deploy), the sitemap must ONLY contain the home page URL.
  if (env.NEXT_PUBLIC_HOME_ONLY === "true") {
    return [
      {
        url: siteConfig.url,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  // Páginas estáticas del sitio
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: siteConfig.url,
      lastModified: now, // ISR: cambia con cada nueva build/revalidación
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/catalogo`,
      lastModified: now, // ISR: se revalida cada hora
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/contacto`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/servicios`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/links`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...(env.NODE_ENV === "development" || env.NEXT_PUBLIC_ENABLE_BLOG === "true"
      ? [
          {
            url: `${siteConfig.url}/blog`,
            lastModified: now,
            changeFrequency: "weekly" as const,
            priority: 0.85,
          },
        ]
      : []),
    {
      url: `${siteConfig.url}/ayuda`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/empresa`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/empresa/sobre-nosotros`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/filosofia`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/empresa/equipo`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/instalaciones`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/proceso-de-confeccion`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/calidad`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/certificaciones`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/responsabilidad-social`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/transparencia`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${siteConfig.url}/empresa/media-kit`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteConfig.url}/legal/privacidad`,
      lastModified: new Date("2026-06-25"),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${siteConfig.url}/legal/terminos`,
      lastModified: new Date("2026-06-25"),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${siteConfig.url}/legal/cookies`,
      lastModified: new Date("2026-06-25"),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${siteConfig.url}/legal/envios`,
      lastModified: new Date("2026-06-25"),
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: `${siteConfig.url}/legal/devoluciones`,
      lastModified: new Date("2026-06-25"),
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];

  // Páginas de categoría del catálogo (una por sector)
  const sectorPages: MetadataRoute.Sitemap = (
    Object.keys(CATEGORIES) as Sector[]
  )
    .filter(
      (sector) =>
        sector !== "universitario" &&
        isCatalogSectorEnabled(sector, env.NODE_ENV)
    )
    .map((sector) => ({
      url: `${siteConfig.url}/catalogo/${sector}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }));

  // ── Hub universitario y páginas SSG por universidad ────────────────────────
  // Definido ANTES de los productos para poder usarlo en la validación de URLs.
  const UNIVERSITY_SLUGS = ["univo", "ieproes", "ugb", "unab", "ues", "uma"];
  const UNIVERSITY_SLUGS_SET = new Set(UNIVERSITY_SLUGS);

  const getSitemapImages = (mainImg?: string | null): string[] | undefined => {
    if (!mainImg) return undefined;
    const branded = toBrandedMediaUrl(mainImg);
    if (!branded.startsWith("https://") && !branded.startsWith("http://")) {
      return undefined;
    }
    const xmlSafeUrl = branded
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return [xmlSafeUrl];
  };

  // Páginas de productos individuales (desde Supabase)
  // Los productos universitarios (sector = "universitario") van a /universidades/[universidad]/[slug]
  // El resto va a /catalogo/[sector]/[slug]
  let productPages: MetadataRoute.Sitemap = [];
  let universityProductPages: MetadataRoute.Sitemap = [];
  try {
    const products = await getAllProductsForSitemap();
    productPages = products
      .filter(
        (p) =>
          Boolean(p.slug) &&
          !p.university &&
          p.sector !== "universitario" &&
          Boolean(CATEGORIES[p.sector as Sector]) &&
          isCatalogSectorEnabled(p.sector, env.NODE_ENV)
      )
      .map((p) => {
        const images = getSitemapImages(p.mainImage);
        return {
          url: `${siteConfig.url}/catalogo/${p.sector}/${p.slug}`,
          lastModified: p.updated_at ? new Date(p.updated_at) : now,
          changeFrequency: "weekly" as const,
          priority: 0.75,
          ...(images ? { images } : {}),
        };
      });

    // Productos universitarios — ruta: /catalogo/universidades/[universidad]/[slug]
    universityProductPages = products
      .filter(
        (p): p is typeof p & { university: string } =>
          Boolean(p.slug) &&
          typeof p.university === "string" &&
          UNIVERSITY_SLUGS_SET.has(p.university)
      )
      .map((p) => {
        const images = getSitemapImages(p.mainImage);
        return {
          url: `${siteConfig.url}/catalogo/universidades/${p.university}/${p.slug}`,
          lastModified: p.updated_at ? new Date(p.updated_at) : now,
          changeFrequency: "weekly" as const,
          priority: 0.8,
          ...(images ? { images } : {}),
        };
      });
  } catch {
    // Si Supabase no está disponible en build time, omitir productos del sitemap
    logger.warn("[sitemap] Could not fetch products for sitemap");
  }

  // Estas son las páginas de más alta intención SEO del proyecto:
  // "uniformes UNIVO San Miguel", "scrubs IEPROES El Salvador", etc.
  const universidadesPages: MetadataRoute.Sitemap = [
    {
      url: `${siteConfig.url}/catalogo/universidades`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    ...UNIVERSITY_SLUGS.map((slug) => ({
      url: `${siteConfig.url}/catalogo/universidades/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
  ];

  // Páginas de detalle de servicios (desde SERVICE_PAGES)
  const serviceDetailPages: MetadataRoute.Sitemap = SERVICE_PAGES.map(
    (service) => ({
      url: `${siteConfig.url}/servicios/${service.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })
  );

  // ── Páginas de detalle de artículos del Blog (/blog/[slug]) ───────────────
  // PREPARADO: Activar únicamente cuando exista la ruta dinámica src/app/(public)/blog/[slug]/page.tsx
  /*
  const blogPostPages: MetadataRoute.Sitemap = getPublishedBlogPosts().map((post) => ({
    url: `${siteConfig.url}/blog/${post.slug}`,
    lastModified: post.publishedAt ? new Date(post.publishedAt) : now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  */

  return [
    ...staticPages,
    ...serviceDetailPages,
    ...sectorPages,
    ...universidadesPages,
    ...universityProductPages,
    ...productPages,
    // ...blogPostPages, // Activar junto con /blog/[slug]
  ];
}
