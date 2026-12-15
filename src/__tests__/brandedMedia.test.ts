import React from "react";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";

const {
  mockRpc,
  mockEnv,
  mockFrom,
  mockUpload,
  mockGetPublicUrl,
  mockProductBySlug,
  mockRelatedProducts,
  mockProductReviews,
  mockAllProductsForSitemap,
} = vi.hoisted(() => ({
  mockRpc: vi.fn().mockResolvedValue({ data: false, error: null }),
  mockEnv: {
    NODE_ENV: "production" as "development" | "test" | "production",
    NEXT_PUBLIC_HOME_ONLY: "false" as "true" | "false",
    NEXT_PUBLIC_ENABLE_BLOG: "false" as "true" | "false",
    NEXT_PUBLIC_SITE_URL: "https://www.confeccionesliss.com",
    NEXT_PUBLIC_SUPABASE_URL: "https://cvbdqsxjfrbwovzpydng.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder_key",
    NEXT_PUBLIC_WHATSAPP_NUMBER: "50373317181",
    NEXT_PUBLIC_CONTACT_EMAIL: "contacto@confeccionesliss.com",
  },
  mockFrom: vi.fn(),
  mockUpload: vi.fn(),
  mockGetPublicUrl: vi.fn(),
  mockProductBySlug: vi.fn(),
  mockRelatedProducts: vi.fn().mockResolvedValue([]),
  mockProductReviews: vi
    .fn()
    .mockResolvedValue({ reviews: [], averageRating: 0, totalCount: 0 }),
  mockAllProductsForSitemap: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("@/lib/logger", () => ({
  logger: {
    log: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: mockRpc,
    from: mockFrom,
  }),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    },
  }),
}));

vi.mock("@/lib/supabaseClient", () => ({
  getSupabaseClient: () => ({
    storage: {
      from: () => ({
        upload: mockUpload,
        getPublicUrl: mockGetPublicUrl,
      }),
    },
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("@/lib/reviewsService", () => ({
  getProductReviews: mockProductReviews,
}));

vi.mock("@/components/catalogo/ProductDetailClient", () => ({
  ProductDetailClient: () =>
    React.createElement("div", { "data-testid": "product-detail-client" }),
}));

import {
  resolveImageUrl,
  toBrandedMediaPath,
  toBrandedMediaUrl,
  getProductMainImage,
  type DbProduct,
} from "@/lib/productShared";
import {
  extractStorageFilename,
  collectProductImageFiles,
} from "@/lib/storageUtils";
import { proxy, config as proxyConfig } from "@/proxy";
import * as catalogService from "@/lib/catalogService";
import { resolveSitemap } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import ImageUploader from "@/components/admin/ImageUploader";

function createProductFixture(overrides: Partial<DbProduct> = {}): DbProduct {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Scrub Médico Sincatex",
    description: "Scrub médico confeccionado en tela Sincatex antifluido.",
    short_description: "Scrub antifluido profesional",
    price: 35,
    old_price: null,
    offer_ends_at: null,
    offer_starts_at: null,
    offer_type: null,
    category: "scrubs-dama",
    category_id: "cat-1",
    tags: ["scrubs"],
    image_path: null,
    images: [
      "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/1770000-scrub.webp",
    ],
    is_active: true,
    slug: "scrub-medico-sincatex",
    sector: "scrubs",
    tallas: ["S", "M", "L"],
    colores: null,
    colores_label: null,
    material: "Sincatex",
    caracteristicas: ["Antifluido"],
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    price_by_size: null,
    offer_by_size: null,
    ...overrides,
  };
}

describe("Tarea 3 — Ruta propia /media/*, rewrites, cache, proxy, SEO y fallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.NODE_ENV = "production";
    mockEnv.NEXT_PUBLIC_HOME_ONLY = "false";
    mockEnv.NEXT_PUBLIC_ENABLE_BLOG = "false";
    mockRpc.mockResolvedValue({ data: false, error: null });
    mockAllProductsForSitemap.mockResolvedValue([]);
  });

  describe("1. next.config.mjs Route Handler /media/* ownership, headers, CSP, images & SSG preservation", () => {
    it("delegates /media/:path* to Route Handler (no external rewrite), preserves Rule 3.5 immutable edge headers, Rule 5 exclusion, and intact images/CSP", async () => {
      const nextConfigModule = await import("../../next.config.mjs");
      const nextConfig = nextConfigModule.default;

      expect("rewrites" in nextConfig).toBe(false);

      const headers = await nextConfig.headers();
      const mediaRule = headers.find(
        (h: { source: string }) => h.source === "/media/:path*"
      );
      expect(mediaRule).toBeDefined();
      expect(mediaRule?.headers).toEqual([
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, s-maxage=31536000, immutable",
        },
        { key: "X-Robots-Tag", value: "all" },
      ]);

      const publicRule = headers.find((h: { source: string }) =>
        h.source.includes("(?!admin|cuenta|api|auth|media|")
      );
      expect(publicRule).toBeDefined();

      // Verify negative lookahead excludes /media/... but keeps /empresa/media-kit & /catalogo/scrubs
      const match = publicRule!.source.match(/^\/\(\(\?!(.+)\)\.\*\)$/);
      expect(match).not.toBeNull();
      const publicRegex = new RegExp(`^\\/(?!${match![1]}).*$`);
      expect(publicRegex.test("/media/scrub-azul.webp")).toBe(false);
      expect(publicRegex.test("/empresa/media-kit")).toBe(true);
      expect(publicRegex.test("/catalogo/scrubs")).toBe(true);

      const cspHeader = publicRule!.headers.find(
        (h: { key: string }) => h.key === "Content-Security-Policy"
      )?.value;
      const imgSrc = cspHeader?.match(/img-src\s+([^;]+)/)?.[1] ?? "";
      expect(imgSrc).toContain("'self'");
      expect(imgSrc).toContain("https://cvbdqsxjfrbwovzpydng.supabase.co");

      expect(nextConfig.images).toEqual({
        formats: ["image/webp"],
        qualities: [75],
        minimumCacheTTL: 31536000,
        deviceSizes: [480, 750, 1080, 1920],
        imageSizes: [48, 96, 256, 384],
        remotePatterns: [
          {
            protocol: "https",
            hostname: "lh3.googleusercontent.com",
          },
          {
            protocol: "https",
            hostname: "cvbdqsxjfrbwovzpydng.supabase.co",
            pathname: "/storage/v1/object/public/**",
          },
        ],
      });
    });

    it("preserves SSG/on-demand directives and avoids headers()/cookies() in public pages", () => {
      const publicDir = path.resolve(process.cwd(), "src/app/(public)");
      const walkPages = (dir: string): string[] => {
        const out: string[] = [];
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (entry.name !== "__tests__") out.push(...walkPages(full));
          } else if (entry.name === "page.tsx") {
            out.push(full);
          }
        }
        return out;
      };

      const pages = walkPages(publicDir);
      expect(pages.length).toBeGreaterThan(20);
      for (const pagePath of pages) {
        const content = fs.readFileSync(pagePath, "utf8");
        expect(content, pagePath).not.toMatch(/from\s+["']next\/headers["']/);
        expect(content, pagePath).not.toContain("force-dynamic");
      }

      const sectorDetail = fs.readFileSync(
        path.join(publicDir, "catalogo/[sector]/[id]/page.tsx"),
        "utf8"
      );
      expect(sectorDetail).toContain("export const revalidate = false;");

      const univDetail = fs.readFileSync(
        path.join(
          publicDir,
          "catalogo/universidades/[universidad]/[id]/page.tsx"
        ),
        "utf8"
      );
      expect(univDetail).toContain("export const revalidate = false;");
    });
  });

  describe("2. src/proxy.ts exclusion of /media/*", () => {
    it("excludes media in config.matcher and allows /media/* even under active killswitch or HOME_ONLY", async () => {
      expect(proxyConfig.matcher[0]).toContain("(?!api|media|");

      // Active production killswitch
      mockEnv.NODE_ENV = "production";
      mockRpc.mockResolvedValue({ data: true, error: null });

      const mediaKillswitchRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/media/177-scrub.webp")
      );
      expect(mediaKillswitchRes.status).toBe(200);
      expect(mediaKillswitchRes.headers.get("location")).toBeNull();

      // /empresa/media-kit is NOT treated as /media/
      const mediaKitKillswitchRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/empresa/media-kit")
      );
      expect(mediaKitKillswitchRes.status).toBe(307);
      expect(mediaKitKillswitchRes.headers.get("location")).toContain(
        "/mantenimiento"
      );

      // HOME_ONLY mode also allows /media/*
      mockRpc.mockResolvedValue({ data: false, error: null });
      mockEnv.NEXT_PUBLIC_HOME_ONLY = "true";
      const mediaHomeOnlyRes = await proxy(
        new NextRequest("https://www.confeccionesliss.com/media/177-scrub.webp")
      );
      expect(mediaHomeOnlyRes.status).toBe(200);
      expect(mediaHomeOnlyRes.headers.get("location")).toBeNull();
    });
  });

  describe("3. src/lib/productShared.ts helpers", () => {
    it("maps Supabase product-images URLs and relative keys to /media/* and https://www.confeccionesliss.com/media/*", () => {
      const supabaseUrl =
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub-azul.webp";
      expect(toBrandedMediaPath(supabaseUrl)).toBe("/media/scrub-azul.webp");
      expect(toBrandedMediaUrl(supabaseUrl)).toBe(
        "https://www.confeccionesliss.com/media/scrub-azul.webp"
      );

      // Nested folder + query
      const nestedUrl =
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/univ/univo/bata.webp?v=2";
      expect(toBrandedMediaPath(nestedUrl)).toBe(
        "/media/univ/univo/bata.webp?v=2"
      );
      expect(toBrandedMediaUrl(nestedUrl)).toBe(
        "https://www.confeccionesliss.com/media/univ/univo/bata.webp?v=2"
      );

      // Relative storage paths
      expect(toBrandedMediaPath("scrub-azul.webp")).toBe(
        "/media/scrub-azul.webp"
      );
      expect(toBrandedMediaPath("product-images/scrub-azul.webp")).toBe(
        "/media/scrub-azul.webp"
      );
      expect(toBrandedMediaUrl("product-images/scrub-azul.webp")).toBe(
        "https://www.confeccionesliss.com/media/scrub-azul.webp"
      );

      // Idempotent for already-branded inputs
      expect(toBrandedMediaPath("/media/scrub-azul.webp")).toBe(
        "/media/scrub-azul.webp"
      );
      expect(toBrandedMediaPath("/media//scrub-azul.webp")).toBe(
        "/media/scrub-azul.webp"
      );
      expect(
        toBrandedMediaPath(
          "https://www.confeccionesliss.com/media/scrub-azul.webp"
        )
      ).toBe("/media/scrub-azul.webp");
      expect(toBrandedMediaUrl("/media/scrub-azul.webp")).toBe(
        "https://www.confeccionesliss.com/media/scrub-azul.webp"
      );

      // Preserves local /images/*, non-product-images buckets, third-party URLs, data:, blob:, and empties
      expect(toBrandedMediaPath("/images/local.webp")).toBe(
        "/images/local.webp"
      );
      expect(toBrandedMediaUrl("/images/local.webp")).toBe(
        "https://www.confeccionesliss.com/images/local.webp"
      );

      const otherBucket =
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/avatars/user.png";
      expect(toBrandedMediaPath(otherBucket)).toBe(otherBucket);
      expect(toBrandedMediaUrl(otherBucket)).toBe(otherBucket);

      const thirdParty = "https://lh3.googleusercontent.com/a/avatar.png";
      expect(toBrandedMediaPath(thirdParty)).toBe(thirdParty);
      expect(toBrandedMediaUrl(thirdParty)).toBe(thirdParty);

      expect(toBrandedMediaPath("data:image/png;base64,AAA")).toBe(
        "data:image/png;base64,AAA"
      );
      expect(toBrandedMediaUrl("data:image/png;base64,AAA")).toBe(
        "data:image/png;base64,AAA"
      );
      expect(
        toBrandedMediaPath("blob:https://www.confeccionesliss.com/1")
      ).toBe("blob:https://www.confeccionesliss.com/1");
      expect(toBrandedMediaPath("")).toBe("");
      expect(toBrandedMediaPath("/media")).toBe("");
      expect(toBrandedMediaPath("/media/")).toBe("");
      expect(toBrandedMediaPath("/media/?v=1")).toBe("");
      expect(toBrandedMediaPath("/media/#hash")).toBe("");
      expect(
        toBrandedMediaPath("https://www.confeccionesliss.com/media/")
      ).toBe("");
      expect(toBrandedMediaUrl("https://www.confeccionesliss.com/media/")).toBe(
        ""
      );
      expect(
        toBrandedMediaPath(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/"
        )
      ).toBe("");
      expect(toBrandedMediaPath("product-images/?v=1")).toBe("");
      expect(toBrandedMediaUrl(null)).toBe("");
      expect(toBrandedMediaUrl(undefined)).toBe("");

      // Case-insensitive schemes and rejection of unsafe/unknown schemes or traversal
      expect(toBrandedMediaPath("DATA:image/png;base64,AAA")).toBe(
        "DATA:image/png;base64,AAA"
      );
      expect(
        toBrandedMediaPath("BLOB:https://www.confeccionesliss.com/1")
      ).toBe("BLOB:https://www.confeccionesliss.com/1");
      expect(
        toBrandedMediaPath(
          "HTTPS://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub-azul.webp"
        )
      ).toBe("/media/scrub-azul.webp");
      expect(toBrandedMediaPath("javascript:alert(1)")).toBe("");
      expect(toBrandedMediaUrl("javascript:alert(1)")).toBe("");
      expect(toBrandedMediaPath("ftp://example.com/a.webp")).toBe("");
      expect(toBrandedMediaPath("//evil.com/x.webp")).toBe("");
      expect(toBrandedMediaUrl("//evil.com/x.webp")).toBe("");
      expect(toBrandedMediaPath("/media/../secret.webp")).toBe("");
      expect(
        toBrandedMediaPath(
          "https://www.confeccionesliss.com/media/%2e%2e/secret.webp"
        )
      ).toBe("");
      expect(
        toBrandedMediaPath(
          "https://www.confeccionesliss.com/media/sub/%2e%2e/secret.webp"
        )
      ).toBe("");
      expect(
        toBrandedMediaPath(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/sub/%2e%2e/secret.webp"
        )
      ).toBe("");

      // resolveImageUrl MUST keep returning canonical Supabase URL for /_next/image
      expect(resolveImageUrl("scrub-azul.webp")).toBe(supabaseUrl);
      expect(resolveImageUrl(supabaseUrl)).toBe(supabaseUrl);
      expect(resolveImageUrl("/media/scrub-azul.webp")).toBe(supabaseUrl);
      expect(
        resolveImageUrl(
          "https://www.confeccionesliss.com/media/scrub-azul.webp"
        )
      ).toBe(supabaseUrl);
      expect(resolveImageUrl("javascript:alert(1)")).toBe("");
      expect(resolveImageUrl("//evil.com/x.webp")).toBe("");
    });

    it("getProductMainImage prefers first non-empty image and falls back to image_path", () => {
      const p1 = createProductFixture({
        images: ["first.webp"],
        image_path: "second.webp",
      });
      expect(getProductMainImage(p1)).toBe(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/first.webp"
      );

      const p2 = createProductFixture({
        images: [],
        image_path: "second.webp",
      });
      expect(getProductMainImage(p2)).toBe(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/second.webp"
      );

      const p3 = createProductFixture({
        images: ["", "   "],
        image_path: "second.webp",
      });
      expect(getProductMainImage(p3)).toBe(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/second.webp"
      );

      const p4 = createProductFixture({
        images: ["", "second.webp"],
        image_path: null,
      });
      expect(getProductMainImage(p4)).toBe(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/second.webp"
      );
    });
  });

  describe("4. catalogService.getAllProductsForSitemap & src/app/sitemap.ts Image Sitemap", () => {
    it("selects image_path & images in getAllProductsForSitemap and emits branded <image:loc> in sitemap XML", async () => {
      const notFn = vi.fn().mockResolvedValue({
        data: [
          {
            slug: "scrub-antifluido-azul",
            sector: "scrubs",
            category: "scrubs-dama",
            updated_at: "2026-12-10T00:00:00Z",
            image_path: null,
            images: [
              "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub-azul.webp?v=1&fmt=webp",
            ],
            categories: { name: "Scrubs Dama", catalog: "scrubs" },
          },
          {
            slug: "scrub-univo-medicina",
            sector: "universitario",
            category: "univo-medicina",
            updated_at: "2026-12-11T00:00:00Z",
            image_path: "univo-med.webp",
            images: null,
            categories: { name: "Medicina", catalog: "univo" },
          },
          {
            slug: "scrub-sin-foto",
            sector: "scrubs",
            category: "scrubs-caballero",
            updated_at: "2026-12-12T00:00:00Z",
            image_path: null,
            images: [],
            categories: { name: "Scrubs Caballero", catalog: "scrubs" },
          },
        ],
        error: null,
      });
      const eqFn = vi.fn().mockReturnValue({ not: notFn });
      const selectFn = vi.fn().mockReturnValue({ eq: eqFn });
      mockFrom.mockReturnValue({ select: selectFn });

      const rows = await catalogService.getAllProductsForSitemap();
      expect(selectFn).toHaveBeenCalledWith(
        expect.stringContaining("image_path")
      );
      expect(selectFn).toHaveBeenCalledWith(expect.stringContaining("images"));
      expect(rows).toHaveLength(3);
      expect(rows[0].mainImage).toBe(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub-azul.webp?v=1&fmt=webp"
      );
      expect(rows[1].mainImage).toBe(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/univo-med.webp"
      );
      expect(rows[2].mainImage).toBeNull();

      const { default: sitemap } = await import("@/app/sitemap");
      const entries = await sitemap();

      const scrubEntry = entries.find((e) =>
        e.url.endsWith("/catalogo/scrubs/scrub-antifluido-azul")
      );
      expect(scrubEntry?.images).toEqual([
        "https://www.confeccionesliss.com/media/scrub-azul.webp?v=1&amp;fmt=webp",
      ]);

      const univEntry = entries.find((e) =>
        e.url.endsWith("/catalogo/universidades/univo/scrub-univo-medicina")
      );
      expect(univEntry?.images).toEqual([
        "https://www.confeccionesliss.com/media/univo-med.webp",
      ]);

      const noImgEntry = entries.find((e) =>
        e.url.endsWith("/catalogo/scrubs/scrub-sin-foto")
      );
      expect(noImgEntry?.images).toBeUndefined();

      const xml = resolveSitemap(entries);
      expect(xml).toContain(
        'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
      );
      expect(xml).toContain(
        "<image:loc>https://www.confeccionesliss.com/media/scrub-azul.webp?v=1&amp;fmt=webp</image:loc>"
      );
      expect(xml).toContain(
        "<image:loc>https://www.confeccionesliss.com/media/univo-med.webp</image:loc>"
      );
    });
  });

  describe("5. Product detail pages OG, Twitter, JSON-LD & /media/* preload alignment", () => {
    it("uses toBrandedMediaUrl in og:image, twitter:image, JSON-LD Product.image and /media/* in preload link on [sector]/[id]", async () => {
      const product = createProductFixture();
      const spyBySlug = vi
        .spyOn(catalogService, "getProductBySlug")
        .mockResolvedValue(product);
      const spyRelated = vi
        .spyOn(catalogService, "getRelatedProducts")
        .mockResolvedValue([]);

      const sectorPageMod =
        await import("@/app/(public)/catalogo/[sector]/[id]/page");
      const metadata = await sectorPageMod.generateMetadata({
        params: Promise.resolve({
          sector: "scrubs",
          id: "scrub-medico-sincatex",
        }),
      });

      const ogImages = metadata.openGraph?.images as Array<{
        url: string;
        secureUrl: string;
      }>;
      expect(ogImages[0].url).toBe(
        "https://www.confeccionesliss.com/media/1770000-scrub.webp"
      );
      expect(ogImages[0].secureUrl).toBe(
        "https://www.confeccionesliss.com/media/1770000-scrub.webp"
      );

      const twImages = metadata.twitter?.images as string[];
      expect(twImages[0]).toBe(
        "https://www.confeccionesliss.com/media/1770000-scrub.webp"
      );

      const jsx = await sectorPageMod.default({
        params: Promise.resolve({
          sector: "scrubs",
          id: "scrub-medico-sincatex",
        }),
      });
      const { container } = render(jsx);

      // React 19 hoists <link rel="preload"> to document.head
      const sectorPreload = document.head.querySelector(
        'link[rel="preload"][as="image"][href="/media/1770000-scrub.webp"]'
      );
      expect(sectorPreload).not.toBeNull();
      const rawSupaPreloads = Array.from(
        document.head.querySelectorAll('link[rel="preload"][as="image"]')
      ).filter((link) =>
        (link.getAttribute("href") ?? "").includes("supabase.co")
      );
      expect(rawSupaPreloads).toEqual([]);

      const scripts = Array.from(
        container.querySelectorAll('script[type="application/ld+json"]')
      );
      const productSchema = scripts
        .map((s) => JSON.parse(s.textContent || "{}"))
        .find((obj) => obj["@type"] === "Product");
      expect(productSchema?.image).toEqual([
        "https://www.confeccionesliss.com/media/1770000-scrub.webp",
      ]);

      spyBySlug.mockRestore();
      spyRelated.mockRestore();
    });

    it("uses toBrandedMediaUrl in og:image, twitter:image, JSON-LD Product.image and /media/* in preload link on universidades/[universidad]/[id]", async () => {
      const univProduct = createProductFixture({
        slug: "uniforme-enfermeria-univo",
        sector: "universitario",
        category: "univo-enfermeria",
        categories: { name: "Enfermería", catalog: "univo" },
        images: [
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/univo-enf.webp",
        ],
      });
      const spyBySlug = vi
        .spyOn(catalogService, "getProductBySlug")
        .mockResolvedValue(univProduct);
      const spyRelated = vi
        .spyOn(catalogService, "getRelatedProducts")
        .mockResolvedValue([]);

      const univPageMod =
        await import("@/app/(public)/catalogo/universidades/[universidad]/[id]/page");
      const metadata = await univPageMod.generateMetadata({
        params: Promise.resolve({
          universidad: "univo",
          id: "uniforme-enfermeria-univo",
        }),
      });

      const ogImages = metadata.openGraph?.images as Array<{
        url: string;
        secureUrl: string;
      }>;
      expect(ogImages[0].url).toBe(
        "https://www.confeccionesliss.com/media/univo-enf.webp"
      );
      expect((metadata.twitter?.images as string[])[0]).toBe(
        "https://www.confeccionesliss.com/media/univo-enf.webp"
      );

      const jsx = await univPageMod.default({
        params: Promise.resolve({
          universidad: "univo",
          id: "uniforme-enfermeria-univo",
        }),
      });
      const { container } = render(jsx);

      // React 19 hoists <link rel="preload"> to document.head
      const univPreload = document.head.querySelector(
        'link[rel="preload"][as="image"][href="/media/univo-enf.webp"]'
      );
      expect(univPreload).not.toBeNull();
      const rawSupaPreloads = Array.from(
        document.head.querySelectorAll('link[rel="preload"][as="image"]')
      ).filter((link) =>
        (link.getAttribute("href") ?? "").includes("supabase.co")
      );
      expect(rawSupaPreloads).toEqual([]);

      const scripts = Array.from(
        container.querySelectorAll('script[type="application/ld+json"]')
      );
      const productSchema = scripts
        .map((s) => JSON.parse(s.textContent || "{}"))
        .find((obj) => obj["@type"] === "Product");
      expect(productSchema?.image).toEqual([
        "https://www.confeccionesliss.com/media/univo-enf.webp",
      ]);

      spyBySlug.mockRestore();
      spyRelated.mockRestore();
    });
  });

  describe("6. src/lib/storageUtils.ts & ImageUploader.tsx", () => {
    it("extracts storage filenames from Supabase URLs, /media/* paths, branded URLs, and rejects non-storage URLs", () => {
      expect(
        extractStorageFilename(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/177-a.webp"
        )
      ).toBe("177-a.webp");
      expect(
        extractStorageFilename(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/sub/177-a.webp?t=1"
        )
      ).toBe("sub/177-a.webp");
      expect(extractStorageFilename("/media/177-a.webp")).toBe("177-a.webp");
      expect(extractStorageFilename("/media/sub/177-a.webp?v=2")).toBe(
        "sub/177-a.webp"
      );
      expect(
        extractStorageFilename(
          "https://www.confeccionesliss.com/media/177-a.webp"
        )
      ).toBe("177-a.webp");
      expect(
        extractStorageFilename(
          "https://confeccionesliss.com/media/sub/177-a.webp?v=3"
        )
      ).toBe("sub/177-a.webp");
      expect(extractStorageFilename("product-images/177-a.webp")).toBe(
        "177-a.webp"
      );
      expect(extractStorageFilename("177-a.webp")).toBe("177-a.webp");

      expect(extractStorageFilename("/media/")).toBeNull();
      expect(extractStorageFilename("/media/?v=1")).toBeNull();
      expect(extractStorageFilename("/media/../secret.webp")).toBeNull();
      expect(
        extractStorageFilename(
          "https://www.confeccionesliss.com/media/%2e%2e/secret.webp"
        )
      ).toBeNull();
      expect(
        extractStorageFilename(
          "https://www.confeccionesliss.com/media/sub/%2e%2e/secret.webp"
        )
      ).toBeNull();
      expect(
        extractStorageFilename(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/sub/%2e%2e/secret.webp"
        )
      ).toBeNull();
      expect(extractStorageFilename("sub\\secret.webp")).toBeNull();
      expect(
        extractStorageFilename(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/avatars/user.png"
        )
      ).toBeNull();
      expect(
        extractStorageFilename(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images"
        )
      ).toBeNull();
      expect(extractStorageFilename("javascript:alert(1)")).toBeNull();
      expect(extractStorageFilename("ftp://example.com/a.webp")).toBeNull();
      expect(extractStorageFilename("/images/local.webp")).toBeNull();
      expect(
        extractStorageFilename("https://www.confeccionesliss.com/images/a.webp")
      ).toBeNull();
      expect(
        extractStorageFilename("https://evil.com/media/hack.webp")
      ).toBeNull();
      expect(
        extractStorageFilename("https://lh3.googleusercontent.com/a/avatar")
      ).toBeNull();
      expect(extractStorageFilename("data:image/png;base64,ABC")).toBeNull();
      expect(extractStorageFilename("blob:https://example.com/1")).toBeNull();
      expect(extractStorageFilename(null)).toBeNull();
      expect(extractStorageFilename("")).toBeNull();

      expect(
        collectProductImageFiles({
          image_path: "/media/main.webp",
          images: [
            "https://www.confeccionesliss.com/media/gallery-1.webp",
            "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/gallery-2.webp",
            "/images/ignored-local.webp",
          ],
        })
      ).toEqual(["main.webp", "gallery-1.webp", "gallery-2.webp"]);
    });

    it("uploads product images in ImageUploader with cacheControl: '31536000'", async () => {
      mockUpload.mockResolvedValue({ error: null });
      mockGetPublicUrl.mockReturnValue({
        data: {
          publicUrl:
            "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/test.webp",
        },
      });

      const originalCreateImageBitmap = (
        window as unknown as { createImageBitmap?: unknown }
      ).createImageBitmap;
      const originalCreateElement = document.createElement.bind(document);

      (window as unknown as { createImageBitmap: unknown }).createImageBitmap =
        vi.fn().mockResolvedValue({
          width: 100,
          height: 100,
          close: vi.fn(),
        });

      const createElementSpy = vi
        .spyOn(document, "createElement")
        .mockImplementation((tagName: string) => {
          if (tagName === "canvas") {
            return {
              width: 0,
              height: 0,
              getContext: () => ({
                drawImage: vi.fn(),
              }),
              toBlob: (cb: (b: Blob | null) => void) =>
                cb(new Blob(["webp"], { type: "image/webp" })),
            } as unknown as HTMLCanvasElement;
          }
          return originalCreateElement(tagName);
        });

      const onUploadSuccess = vi.fn();
      const { container } = render(
        React.createElement(ImageUploader, {
          onUploadSuccess,
          currentImage: null,
          onRemoveImage: vi.fn(),
        })
      );

      const fileInput = container.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      const file = new File(["img"], "scrub.webp", { type: "image/webp" });
      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() => {
        expect(mockUpload).toHaveBeenCalledTimes(1);
      });

      expect(mockUpload).toHaveBeenCalledWith(
        expect.stringMatching(/\.webp$/),
        expect.any(File),
        expect.objectContaining({
          cacheControl: "31536000",
          upsert: false,
          contentType: "image/webp",
        })
      );
      expect(onUploadSuccess).toHaveBeenCalledWith(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/test.webp"
      );

      createElementSpy.mockRestore();
      (window as unknown as { createImageBitmap?: unknown }).createImageBitmap =
        originalCreateImageBitmap;
    });
  });
});
