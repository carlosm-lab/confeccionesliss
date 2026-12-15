import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { NextRequest } from "next/server";

const { mockGetAllProductsForSitemap, mockRpc, mockPush, mockEnv } = vi.hoisted(
  () => ({
    mockGetAllProductsForSitemap: vi.fn().mockResolvedValue([]),
    mockRpc: vi.fn().mockResolvedValue({ data: false }),
    mockPush: vi.fn(),
    mockEnv: {
      NODE_ENV: "production" as "development" | "test" | "production",
      NEXT_PUBLIC_HOME_ONLY: "false" as "true" | "false",
      NEXT_PUBLIC_ENABLE_BLOG: "false" as "true" | "false",
      NEXT_PUBLIC_SITE_URL: "https://www.confeccionesliss.com",
      NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder_key",
    },
  })
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/catalogo",
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    prefetch: _prefetch,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    prefetch?: boolean;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
    React.createElement("a", { href, ...rest }, children),
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("@/lib/catalogService", () => ({
  getAllProductsForSitemap: mockGetAllProductsForSitemap,
}));

vi.mock("@/lib/supabaseClient", () => ({
  getSupabaseClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: [], error: null }),
    })),
  })),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
  })),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    rpc: mockRpc,
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      not: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    })),
  })),
}));

import {
  isCatalogSectorEnabled,
  getEnabledGeneralCatalogSectors,
  isCatalogProductVisible,
} from "@/config/catalogs";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { proxy } from "@/proxy";
import { CategoryHubClient } from "@/components/catalogo/CategoryHubClient";
import { SearchModal } from "@/components/layout/SearchModal";
import nextConfig from "../../../../../next.config.mjs";

const SECONDARY_SECTORS = [
  "escolar",
  "corporativo",
  "deportivo",
  "accesorios",
  "lenceria",
  "sublimacion",
  "ropa-calzado",
  "tops",
  "limpiapipas",
] as const;

const ALL_GENERAL_SECTORS = ["scrubs", ...SECONDARY_SECTORS] as const;

const UNIVERSITY_SLUGS = [
  "univo",
  "ieproes",
  "ugb",
  "unab",
  "ues",
  "uma",
] as const;

describe("Tarea 2 — Sector Gating, Sitemap, Robots, Proxy, UI & Redirects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.NODE_ENV = "production";
    mockEnv.NEXT_PUBLIC_HOME_ONLY = "false";
    mockEnv.NEXT_PUBLIC_ENABLE_BLOG = "false";
    mockRpc.mockResolvedValue({ data: false });
    mockGetAllProductsForSitemap.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("src/config/catalogs.ts", () => {
    it("enables ONLY scrubs and universitario in production", () => {
      expect(isCatalogSectorEnabled("scrubs", "production")).toBe(true);
      expect(isCatalogSectorEnabled("universitario", "production")).toBe(true);

      for (const sector of SECONDARY_SECTORS) {
        expect(
          isCatalogSectorEnabled(sector, "production"),
          `Expected secondary sector "${sector}" to be disabled in production`
        ).toBe(false);
      }

      for (const unknown of ["unknown", "otro", "", "univo"]) {
        expect(
          isCatalogSectorEnabled(unknown, "production"),
          `Expected "${unknown}" to return false in production`
        ).toBe(false);
      }
    });

    it("enables all 10 general sectors and universitario in development", () => {
      for (const sector of ALL_GENERAL_SECTORS) {
        expect(
          isCatalogSectorEnabled(sector, "development"),
          `Expected general sector "${sector}" to be enabled in development`
        ).toBe(true);
      }
      expect(isCatalogSectorEnabled("universitario", "development")).toBe(true);
      expect(isCatalogSectorEnabled("unknown", "development")).toBe(false);
    });

    it("returns ['scrubs'] in production and all 10 general sectors in development from getEnabledGeneralCatalogSectors", () => {
      expect(getEnabledGeneralCatalogSectors("production")).toEqual(["scrubs"]);
      expect(getEnabledGeneralCatalogSectors("development")).toEqual([
        ...ALL_GENERAL_SECTORS,
      ]);
    });

    it("filters product visibility in production to scrubs and university products only", () => {
      // Visible: scrubs
      expect(isCatalogProductVisible({ sector: "scrubs" }, "production")).toBe(
        true
      );
      expect(
        isCatalogProductVisible(
          { sector: null, categories: { catalog: "scrubs" } },
          "production"
        )
      ).toBe(true);

      // Visible: universitario via sector, categories.catalog, or category
      expect(
        isCatalogProductVisible({ sector: "universitario" }, "production")
      ).toBe(true);
      expect(
        isCatalogProductVisible(
          { sector: null, categories: { catalog: "univo" } },
          "production"
        )
      ).toBe(true);
      expect(
        isCatalogProductVisible(
          { sector: null, category: "medicina-ugb" },
          "production"
        )
      ).toBe(true);

      // Hidden: secondary sectors
      for (const sector of SECONDARY_SECTORS) {
        expect(
          isCatalogProductVisible({ sector }, "production"),
          `Expected product with sector "${sector}" to be hidden in production`
        ).toBe(false);
        expect(
          isCatalogProductVisible(
            { sector: null, categories: { catalog: sector } },
            "production"
          ),
          `Expected product with categories.catalog "${sector}" to be hidden in production`
        ).toBe(false);
      }
    });
  });

  describe("src/app/sitemap.ts", () => {
    it("includes scrubs, universidades, all 6 university hubs, scrubs/university products, and excludes secondary sectors & their products in production", async () => {
      mockEnv.NODE_ENV = "production";
      mockGetAllProductsForSitemap.mockResolvedValue([
        {
          slug: "scrub-antifluido-azul",
          sector: "scrubs",
          university: null,
          updated_at: "2026-12-01T00:00:00Z",
          category: "scrubs-dama",
        },
        {
          slug: "camisa-polo-escolar",
          sector: "escolar",
          university: null,
          updated_at: "2026-12-01T00:00:00Z",
          category: "camisas-escolares",
        },
        {
          slug: "polo-empresarial-negro",
          sector: "corporativo",
          university: null,
          updated_at: "2026-12-01T00:00:00Z",
          category: "polos-corporativos",
        },
        {
          slug: "scrub-univo-medicina",
          sector: "universitario",
          university: "univo",
          updated_at: "2026-12-01T00:00:00Z",
          category: "medicina-univo",
        },
        {
          slug: "scrub-ieproes-enfermeria",
          sector: "universitario",
          university: "ieproes",
          updated_at: "2026-12-01T00:00:00Z",
          category: "enfermeria-ieproes",
        },
      ]);

      const entries = await sitemap();
      const pathnames = entries.map((e) => new URL(e.url).pathname);

      // Included routes
      expect(pathnames).toContain("/catalogo/scrubs");
      expect(pathnames).toContain("/catalogo/universidades");
      for (const uni of UNIVERSITY_SLUGS) {
        expect(pathnames).toContain(`/catalogo/universidades/${uni}`);
      }
      expect(pathnames).toContain("/catalogo/scrubs/scrub-antifluido-azul");
      expect(pathnames).toContain(
        "/catalogo/universidades/univo/scrub-univo-medicina"
      );
      expect(pathnames).toContain(
        "/catalogo/universidades/ieproes/scrub-ieproes-enfermeria"
      );

      // Excluded secondary sectors and secondary product URLs
      for (const sector of SECONDARY_SECTORS) {
        expect(pathnames).not.toContain(`/catalogo/${sector}`);
        expect(
          pathnames.some((p) => p.startsWith(`/catalogo/${sector}/`)),
          `Expected no URLs under /catalogo/${sector}/`
        ).toBe(false);
      }
      expect(pathnames).not.toContain("/catalogo/escolar/camisa-polo-escolar");
      expect(pathnames).not.toContain(
        "/catalogo/corporativo/polo-empresarial-negro"
      );
    });
  });

  describe("src/app/robots.ts", () => {
    it("allows '/' and points sitemap to https://www.confeccionesliss.com/sitemap.xml without disallowing /catalogo", () => {
      mockEnv.NODE_ENV = "production";
      const result = robots();

      expect(result.sitemap).toBe(
        "https://www.confeccionesliss.com/sitemap.xml"
      );
      const rules = Array.isArray(result.rules)
        ? result.rules[0]
        : result.rules;
      expect(rules.allow).toBe("/");
      const disallowList = Array.isArray(rules.disallow)
        ? rules.disallow
        : rules.disallow
          ? [rules.disallow]
          : [];
      expect(disallowList).not.toContain("/catalogo");
      expect(disallowList).not.toContain("/catalogo/");
    });
  });

  describe("src/proxy.ts", () => {
    it("rewrites secondary catalog routes to /not-found with 404 in production while allowing scrubs and universities", async () => {
      mockEnv.NODE_ENV = "production";

      for (const blockedPath of [
        "/catalogo/escolar",
        "/catalogo/corporativo",
        "/catalogo/escolar/camisa-1",
      ]) {
        const req = new NextRequest(
          `https://www.confeccionesliss.com${blockedPath}`
        );
        const res = await proxy(req);

        expect(res.status, `Expected 404 for ${blockedPath}`).toBe(404);
        const rewriteTarget = res.headers.get("x-middleware-rewrite");
        expect(rewriteTarget).not.toBeNull();
        expect(new URL(rewriteTarget!).pathname).toBe("/not-found");
      }

      for (const allowedPath of [
        "/catalogo/scrubs",
        "/catalogo/universidades/univo",
      ]) {
        const req = new NextRequest(
          `https://www.confeccionesliss.com${allowedPath}`
        );
        const res = await proxy(req);

        expect(res.status, `Expected non-404 for ${allowedPath}`).not.toBe(404);
        expect(res.headers.get("x-middleware-rewrite")).toBeNull();
      }
    });
  });

  describe("CategoryHubClient", () => {
    it("renders ONLY /catalogo/scrubs and /catalogo/universidades sector links in production", () => {
      vi.stubEnv("NODE_ENV", "production");

      render(
        React.createElement(CategoryHubClient, {
          productCounts: { scrubs: 10, universitario: 6, escolar: 5 },
        })
      );

      const links = screen.getAllByRole("link");
      const sectorHrefs = links
        .map((el) => el.getAttribute("href"))
        .filter((href): href is string =>
          Boolean(href?.startsWith("/catalogo/"))
        );

      expect(sectorHrefs).toEqual([
        "/catalogo/scrubs",
        "/catalogo/universidades",
      ]);
      for (const sector of SECONDARY_SECTORS) {
        expect(sectorHrefs).not.toContain(`/catalogo/${sector}`);
      }
    });
  });

  describe("SearchModal", () => {
    it("shows ONLY Scrubs and Universitario idle category chips in production", () => {
      vi.stubEnv("NODE_ENV", "production");

      render(
        React.createElement(SearchModal, {
          isOpen: true,
          onClose: vi.fn(),
        })
      );

      const dialog = screen.getByRole("dialog", { name: "Buscar productos" });
      const chipLabels = within(dialog)
        .getAllByRole("button")
        .map((btn) => btn.textContent?.trim())
        .filter((text): text is string => Boolean(text));

      expect(chipLabels).toEqual(["Scrubs", "Universitario"]);
      for (const hiddenLabel of [
        "Escolar",
        "Corporativo",
        "Deportivo",
        "Accesorios",
      ]) {
        expect(chipLabels).not.toContain(hiddenLabel);
      }
    });
  });

  describe("next.config.mjs redirects()", () => {
    it("defines a single canonical apex-to-www 301 redirect without permanent: true", async () => {
      const redirects = await nextConfig.redirects();

      const apexRedirects = redirects.filter(
        (r) =>
          Array.isArray(r.has) &&
          r.has.some(
            (cond) =>
              cond.type === "host" && cond.value === "confeccionesliss.com"
          )
      );

      expect(apexRedirects).toHaveLength(1);
      expect(apexRedirects[0]).toMatchObject({
        source: "/:path*",
        destination: "https://www.confeccionesliss.com/:path*",
        statusCode: 301,
        has: [{ type: "host", value: "confeccionesliss.com" }],
      });
      expect(apexRedirects[0].destination).not.toContain("$1");
      expect("permanent" in apexRedirects[0]).toBe(false);
    });
  });
});
