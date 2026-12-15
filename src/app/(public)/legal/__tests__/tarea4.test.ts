import React from "react";
import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { Metadata } from "next";

const { mockPush, mockGetAllProductsForSitemap, mockEnv } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockGetAllProductsForSitemap: vi.fn().mockResolvedValue([]),
  mockEnv: {
    NODE_ENV: "production" as "development" | "test" | "production",
    NEXT_PUBLIC_HOME_ONLY: "false" as "true" | "false",
    NEXT_PUBLIC_ENABLE_BLOG: "false" as "true" | "false",
    NEXT_PUBLIC_SITE_URL: "https://www.confeccionesliss.com",
    NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder_key",
    NEXT_PUBLIC_WHATSAPP_NUMBER: "50373317181",
    NEXT_PUBLIC_CONTACT_EMAIL: "contacto@confeccionesliss.com",
  },
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/legal/privacidad",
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

vi.mock("@/lib/catalogService", () => ({
  getAllProductsForSitemap: mockGetAllProductsForSitemap,
}));

import LegalArticleReader from "@/components/legal/LegalArticleReader";
import sitemap from "@/app/sitemap";

const TestableLegalArticleReader = LegalArticleReader as React.ComponentType<
  Omit<React.ComponentProps<typeof LegalArticleReader>, "children"> & {
    children?: React.ReactNode;
  }
>;

import {
  metadata as hubMetadata,
  dynamic as hubDynamic,
} from "@/app/(public)/legal/page";
import {
  metadata as privacidadMetadata,
  dynamic as privacidadDynamic,
} from "@/app/(public)/legal/privacidad/page";
import {
  metadata as terminosMetadata,
  dynamic as terminosDynamic,
} from "@/app/(public)/legal/terminos/page";
import {
  metadata as cookiesMetadata,
  dynamic as cookiesDynamic,
} from "@/app/(public)/legal/cookies/page";
import {
  metadata as enviosMetadata,
  dynamic as enviosDynamic,
} from "@/app/(public)/legal/envios/page";
import {
  metadata as devolucionesMetadata,
  dynamic as devolucionesDynamic,
} from "@/app/(public)/legal/devoluciones/page";
import {
  metadata as accesibilidadMetadata,
  dynamic as accesibilidadDynamic,
} from "@/app/(public)/legal/accesibilidad/page";
import {
  metadata as comunicacionesMetadata,
  dynamic as comunicacionesDynamic,
} from "@/app/(public)/legal/comunicaciones/page";
import {
  metadata as confeccionMetadata,
  dynamic as confeccionDynamic,
} from "@/app/(public)/legal/confeccion/page";
import {
  metadata as contratacionMetadata,
  dynamic as contratacionDynamic,
} from "@/app/(public)/legal/contratacion/page";
import {
  metadata as cotizacionesMetadata,
  dynamic as cotizacionesDynamic,
} from "@/app/(public)/legal/cotizaciones/page";
import {
  metadata as deberesMetadata,
  dynamic as deberesDynamic,
} from "@/app/(public)/legal/deberes/page";
import {
  metadata as derechosMetadata,
  dynamic as derechosDynamic,
} from "@/app/(public)/legal/derechos/page";
import {
  metadata as disputasMetadata,
  dynamic as disputasDynamic,
} from "@/app/(public)/legal/disputas/page";
import {
  metadata as fotografiaMetadata,
  dynamic as fotografiaDynamic,
} from "@/app/(public)/legal/fotografia/page";
import {
  metadata as garantiaMetadata,
  dynamic as garantiaDynamic,
} from "@/app/(public)/legal/garantia/page";
import {
  metadata as iaMetadata,
  dynamic as iaDynamic,
} from "@/app/(public)/legal/ia/page";
import {
  metadata as mayoreoMetadata,
  dynamic as mayoreoDynamic,
} from "@/app/(public)/legal/mayoreo/page";
import {
  metadata as promocionesMetadata,
  dynamic as promocionesDynamic,
} from "@/app/(public)/legal/promociones/page";
import {
  metadata as referidosMetadata,
  dynamic as referidosDynamic,
} from "@/app/(public)/legal/referidos/page";
import {
  metadata as tercerosMetadata,
  dynamic as tercerosDynamic,
} from "@/app/(public)/legal/terceros/page";
import {
  metadata as ugcMetadata,
  dynamic as ugcDynamic,
} from "@/app/(public)/legal/ugc/page";

const CORE_TRUST_SLUGS = [
  "privacidad",
  "terminos",
  "cookies",
  "envios",
  "devoluciones",
] as const;

const SECONDARY_SLUGS = [
  "accesibilidad",
  "comunicaciones",
  "confeccion",
  "contratacion",
  "cotizaciones",
  "deberes",
  "derechos",
  "disputas",
  "fotografia",
  "garantia",
  "ia",
  "mayoreo",
  "promociones",
  "referidos",
  "terceros",
  "ugc",
] as const;

const ALL_SUBROUTE_SLUGS = [...CORE_TRUST_SLUGS, ...SECONDARY_SLUGS] as const;

type LegalRouteEntry = {
  route: string;
  slug: string | null;
  dynamic: string;
  metadata: Metadata;
  expectedIndex: boolean;
};

const LEGAL_ROUTE_ENTRIES: LegalRouteEntry[] = [
  {
    route: "/legal",
    slug: null,
    dynamic: hubDynamic,
    metadata: hubMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/privacidad",
    slug: "privacidad",
    dynamic: privacidadDynamic,
    metadata: privacidadMetadata,
    expectedIndex: true,
  },
  {
    route: "/legal/terminos",
    slug: "terminos",
    dynamic: terminosDynamic,
    metadata: terminosMetadata,
    expectedIndex: true,
  },
  {
    route: "/legal/cookies",
    slug: "cookies",
    dynamic: cookiesDynamic,
    metadata: cookiesMetadata,
    expectedIndex: true,
  },
  {
    route: "/legal/envios",
    slug: "envios",
    dynamic: enviosDynamic,
    metadata: enviosMetadata,
    expectedIndex: true,
  },
  {
    route: "/legal/devoluciones",
    slug: "devoluciones",
    dynamic: devolucionesDynamic,
    metadata: devolucionesMetadata,
    expectedIndex: true,
  },
  {
    route: "/legal/accesibilidad",
    slug: "accesibilidad",
    dynamic: accesibilidadDynamic,
    metadata: accesibilidadMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/comunicaciones",
    slug: "comunicaciones",
    dynamic: comunicacionesDynamic,
    metadata: comunicacionesMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/confeccion",
    slug: "confeccion",
    dynamic: confeccionDynamic,
    metadata: confeccionMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/contratacion",
    slug: "contratacion",
    dynamic: contratacionDynamic,
    metadata: contratacionMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/cotizaciones",
    slug: "cotizaciones",
    dynamic: cotizacionesDynamic,
    metadata: cotizacionesMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/deberes",
    slug: "deberes",
    dynamic: deberesDynamic,
    metadata: deberesMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/derechos",
    slug: "derechos",
    dynamic: derechosDynamic,
    metadata: derechosMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/disputas",
    slug: "disputas",
    dynamic: disputasDynamic,
    metadata: disputasMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/fotografia",
    slug: "fotografia",
    dynamic: fotografiaDynamic,
    metadata: fotografiaMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/garantia",
    slug: "garantia",
    dynamic: garantiaDynamic,
    metadata: garantiaMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/ia",
    slug: "ia",
    dynamic: iaDynamic,
    metadata: iaMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/mayoreo",
    slug: "mayoreo",
    dynamic: mayoreoDynamic,
    metadata: mayoreoMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/promociones",
    slug: "promociones",
    dynamic: promocionesDynamic,
    metadata: promocionesMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/referidos",
    slug: "referidos",
    dynamic: referidosDynamic,
    metadata: referidosMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/terceros",
    slug: "terceros",
    dynamic: tercerosDynamic,
    metadata: tercerosMetadata,
    expectedIndex: false,
  },
  {
    route: "/legal/ugc",
    slug: "ugc",
    dynamic: ugcDynamic,
    metadata: ugcMetadata,
    expectedIndex: false,
  },
];

describe("Tarea 4 — Ordenamiento de rutas legales, eliminación de duplicación 2× DOM y control de indexación en /legal/*", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.NODE_ENV = "production";
    mockEnv.NEXT_PUBLIC_HOME_ONLY = "false";
    mockEnv.NEXT_PUBLIC_ENABLE_BLOG = "false";
    mockGetAllProductsForSitemap.mockResolvedValue([]);
    try {
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
  });

  describe("LegalArticleReader", () => {
    it("mounts single DOM tree: exactly 1 h1, 1 UNIQUE_BODY_MARKER, 1 footer, and 1 'Volver a documentos legales' link", () => {
      const { container } = render(
        React.createElement(
          TestableLegalArticleReader,
          {
            title: "Política de Prueba",
            date: "25 Jun, 2026",
            readingTime: 10,
          },
          React.createElement("p", null, "UNIQUE_BODY_MARKER")
        )
      );

      expect(container.querySelectorAll("h1").length).toBe(1);
      expect(screen.getAllByText("UNIQUE_BODY_MARKER")).toHaveLength(1);
      expect(container.querySelectorAll("footer").length).toBe(1);

      const backLinks = screen.getAllByRole("link", {
        name: /Volver a documentos legales/i,
      });
      expect(backLinks).toHaveLength(1);
      expect(backLinks[0]).toHaveAttribute("href", "/legal");
    });

    it("invokes router.push('/legal') when clicking close button and when pressing Escape", () => {
      render(
        React.createElement(
          TestableLegalArticleReader,
          {
            title: "Política de Prueba",
            date: "25 Jun, 2026",
            readingTime: 10,
          },
          React.createElement("p", null, "UNIQUE_BODY_MARKER")
        )
      );

      const closeButton = screen.getByRole("button", {
        name: /Cerrar y volver a documentos legales/i,
      });
      fireEvent.click(closeButton);
      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenLastCalledWith("/legal");

      fireEvent.keyDown(window, { key: "Escape" });
      expect(mockPush).toHaveBeenCalledTimes(2);
      expect(mockPush).toHaveBeenLastCalledWith("/legal");
    });
  });

  describe("All 22 /legal routes (hub + 21 subroutes)", () => {
    it("covers the hub plus all 21 subroutes on disk", () => {
      const legalDir = path.resolve(process.cwd(), "src/app/(public)/legal");
      const diskSubroutes = fs
        .readdirSync(legalDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && d.name !== "__tests__")
        .map((d) => d.name)
        .sort();

      expect(diskSubroutes).toEqual([...ALL_SUBROUTE_SLUGS].sort());
      expect(LEGAL_ROUTE_ENTRIES).toHaveLength(22);
    });

    it.each(LEGAL_ROUTE_ENTRIES)(
      "$route exports dynamic === 'force-static' and expected metadata.robots (index: $expectedIndex, follow: true)",
      ({ route, dynamic, metadata, expectedIndex }) => {
        expect(dynamic, `${route} dynamic`).toBe("force-static");

        const robots = metadata.robots;
        expect(robots, `${route} metadata.robots`).toBeDefined();
        expect(typeof robots, `${route} metadata.robots type`).toBe("object");
        expect(robots).not.toBeNull();

        if (typeof robots === "object" && robots !== null) {
          expect(robots.index, `${route} robots.index`).toBe(expectedIndex);
          expect(robots.follow, `${route} robots.follow`).toBe(true);

          if (
            typeof robots.googleBot === "object" &&
            robots.googleBot !== null
          ) {
            expect(robots.googleBot.index, `${route} googleBot.index`).toBe(
              expectedIndex
            );
            expect(robots.googleBot.follow, `${route} googleBot.follow`).toBe(
              true
            );
          }
        }
      }
    );

    it("ensures none of the 21 subroute page.tsx files reference LegalHubBackground", () => {
      const legalDir = path.resolve(process.cwd(), "src/app/(public)/legal");

      for (const slug of ALL_SUBROUTE_SLUGS) {
        const pagePath = path.join(legalDir, slug, "page.tsx");
        const content = fs.readFileSync(pagePath, "utf8");
        expect(
          content,
          `Expected ${slug}/page.tsx not to reference LegalHubBackground`
        ).not.toContain("LegalHubBackground");
      }
    });

    it("ensures none of the 22 legal/**/loading.tsx files reference @aejkatappaja/phantom-ui", () => {
      const legalDir = path.resolve(process.cwd(), "src/app/(public)/legal");
      const loadingPaths = [
        path.join(legalDir, "loading.tsx"),
        ...ALL_SUBROUTE_SLUGS.map((slug) =>
          path.join(legalDir, slug, "loading.tsx")
        ),
      ];

      expect(loadingPaths).toHaveLength(22);
      for (const loadingPath of loadingPaths) {
        expect(fs.existsSync(loadingPath), `${loadingPath} exists`).toBe(true);
        const content = fs.readFileSync(loadingPath, "utf8");
        expect(
          content,
          `Expected ${loadingPath} not to reference @aejkatappaja/phantom-ui`
        ).not.toContain("@aejkatappaja/phantom-ui");
      }
    });
  });

  describe("src/app/sitemap.ts", () => {
    it("includes the 5 core trust legal routes and excludes /legal and all 16 secondary legal policies", async () => {
      const entries = await sitemap();
      const pathnames = entries.map((entry) => new URL(entry.url).pathname);

      for (const slug of CORE_TRUST_SLUGS) {
        expect(pathnames).toContain(`/legal/${slug}`);
      }

      expect(pathnames).not.toContain("/legal");
      for (const slug of SECONDARY_SLUGS) {
        expect(pathnames).not.toContain(`/legal/${slug}`);
      }
    });
  });
});
