import React from "react";
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { mockPush, mockEnv, mockOrder } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockOrder: vi.fn(),
  mockEnv: {
    NODE_ENV: "production" as "development" | "test" | "production",
    NEXT_PUBLIC_HOME_ONLY: "false" as "true" | "false",
    NEXT_PUBLIC_ENABLE_BLOG: "false" as "true" | "false",
    NEXT_PUBLIC_SITE_URL: "https://www.confeccionesliss.com",
    NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder_key",
    NEXT_PUBLIC_WHATSAPP_NUMBER: "50373317181",
    NEXT_PUBLIC_CONTACT_EMAIL: "contacto@confeccionesliss.com",
    NEXT_PUBLIC_GA_MEASUREMENT_ID: "",
    NEXT_PUBLIC_META_PIXEL_ID: "",
  },
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("next/font/google", () => ({
  Manrope: () => ({ variable: "--font-sans" }),
  Noto_Serif: () => ({ variable: "--font-serif" }),
}));

vi.mock("@/app/globals.css", () => ({}));

vi.mock("@/providers", () => ({
  Providers: ({ children }: { children: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children),
}));

vi.mock("@/components/analytics/AnalyticsScripts", () => ({
  AnalyticsScripts: () => null,
}));

vi.mock("@/components/layout/MaterialSymbolsLoader", () => ({
  MaterialSymbolsLoader: () => null,
}));

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        order: mockOrder,
      }),
    }),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/contacto",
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

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    priority: _priority,
    unoptimized: _unoptimized,
    fill: _fill,
    blurDataURL: _blurDataURL,
    placeholder: _placeholder,
    ...rest
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    priority?: boolean;
    unoptimized?: boolean;
    fill?: boolean;
    blurDataURL?: string;
    placeholder?: string;
  }) =>
    React.createElement("img", {
      src: typeof src === "string" ? src : "",
      alt,
      ...rest,
    }),
}));

vi.mock("@/actions/contact", () => ({
  sendContactMessage: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock("@/components/contacto/LazyMap", () => ({
  LazyMap: ({ title, src }: { title: string; src: string }) =>
    React.createElement("div", {
      "data-testid": "lazy-map",
      "data-title": title,
      "data-src": src,
    }),
}));

import { siteConfig, SUPER_ADMIN_EMAIL } from "@/config/site";
import RootLayout from "@/app/layout";
import { getGoogleReviews } from "@/lib/googleReviewsService";
import { GoogleReviews } from "@/components/seo/GoogleReviews";
import { NapContacto } from "@/components/seo/NapContacto";
import ContactoPage from "@/app/(public)/contacto/page";
import { SHIPPING_DETAILS_SV, schemaFAQ } from "@/lib/schemas";
import PoliticaComunicacionesPage from "@/app/(public)/legal/comunicaciones/page";
import PrivacidadPage from "@/app/(public)/legal/privacidad/page";
import TerminosPage from "@/app/(public)/legal/terminos/page";
import { LinksPageClient } from "@/app/(public)/links/LinksPageClient";

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      results.push(...walkFiles(fullPath));
    } else if (!/\.test\.(ts|tsx|js|jsx)$/i.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("Tarea 5 — Coherencia de SEO Local, datos NAP, correos oficiales y redes sociales", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOrder.mockResolvedValue({
      data: null,
      error: { message: "offline-test-fallback" },
    });
  });

  describe("siteConfig (src/config/site.ts)", () => {
    it("exposes official emails, real Saturday schedule, @confeccionliss handles, and decoupled SUPER_ADMIN_EMAIL", () => {
      expect(siteConfig.email).toBe("soporte@confeccionesliss.com");
      expect(siteConfig.emails).toEqual({
        support: "soporte@confeccionesliss.com",
        business: "negocios@confeccionesliss.com",
        notifications: "notificaciones@confeccionesliss.com",
      });

      expect(siteConfig.schedule).toContain("Sáb 8:00 a.m. – 12:00 p.m.");
      expect(siteConfig.scheduleDetail).toEqual({
        weekdays: "8:00 a.m. – 5:00 p.m.",
        saturday: "8:00 a.m. – 12:00 p.m.",
        sunday: "Cerrado",
      });

      expect(siteConfig.twitterHandle).toBe("@confeccionliss");
      expect(siteConfig.links.instagram).toContain("confeccionliss");
      expect(siteConfig.links.tiktok).toContain("@confeccionliss");
      expect(siteConfig.links.youtube).toContain("@confeccionliss");
      expect(siteConfig.links.threads).toContain("@confeccionliss");
      expect(siteConfig.links.twitter).toContain("confeccionliss");

      expect(SUPER_ADMIN_EMAIL).toBe(
        process.env.NEXT_PUBLIC_CONTACT_EMAIL ??
          mockEnv.NEXT_PUBLIC_CONTACT_EMAIL
      );
      expect(SUPER_ADMIN_EMAIL).not.toBe(siteConfig.email);
      expect(SUPER_ADMIN_EMAIL).not.toBe(siteConfig.emails.business);
    });
  });

  describe("RootLayout JSON-LD ClothingStore (src/app/layout.tsx)", () => {
    it("outputs Saturday 08:00–12:00, both support/business contactPoints, and 17 reviews in AggregateRating", () => {
      const html = renderToStaticMarkup(
        React.createElement(RootLayout, null, React.createElement("div"))
      );
      const match = html.match(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
      );
      expect(match).not.toBeNull();

      const parsed = JSON.parse(match![1].replace(/\\u003c/g, "<"));
      const graph = parsed["@graph"] as Array<Record<string, unknown>>;
      const business = graph.find((node) => node["@type"] === "ClothingStore");
      expect(business).toBeDefined();

      expect(business?.email).toBe("soporte@confeccionesliss.com");
      expect(business?.openingHours).toEqual([
        "Mo-Fr 08:00-17:00",
        "Sa 08:00-12:00",
      ]);
      expect(business?.openingHours).not.toContain("Mo-Sa 08:00-17:00");

      const openingSpecs = business?.openingHoursSpecification as Array<{
        dayOfWeek: string | string[];
        opens: string;
        closes: string;
      }>;
      expect(openingSpecs).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            dayOfWeek: "Saturday",
            opens: "08:00",
            closes: "12:00",
          }),
        ])
      );

      const contactPoints = business?.contactPoint as Array<{
        email: string;
        contactType: string;
      }>;
      const contactEmails = contactPoints.map((cp) => cp.email);
      expect(contactEmails).toContain("soporte@confeccionesliss.com");
      expect(contactEmails).toContain("negocios@confeccionesliss.com");

      const aggregateRating = business?.aggregateRating as {
        ratingCount: string;
        reviewCount: string;
      };
      expect(aggregateRating.ratingCount).toBe("17");
      expect(aggregateRating.reviewCount).toBe("17");
      expect(JSON.stringify(business)).not.toContain('"21"');
    });
  });

  describe("GoogleReviews & REAL_GOOGLE_REVIEWS_FALLBACK", () => {
    it("falls back to exactly 17 clean reviews without anomalous authors and renders '17 reseñas'", async () => {
      const reviews = await getGoogleReviews();
      expect(reviews).toHaveLength(17);

      const anomalousAuthors = [
        "ツツ",
        "pepa pig",
        "Melisa López",
        "Carlos Molina",
        "Jackelline Lisseth Molina Villacorta",
      ];
      const authorNames = reviews.map((r) => r.author_name);
      for (const badAuthor of anomalousAuthors) {
        expect(authorNames).not.toContain(badAuthor);
      }

      const { container } = render(
        React.createElement(GoogleReviews, { reviews })
      );
      const text = container.textContent ?? "";
      expect(text).toContain("17 reseñas");
      expect(text).not.toContain("21 reseñas");
    });

    it("filters out excluded authors ('ツツ', 'pepa pig', etc.) returned by Supabase and caps results to 17 reviews", async () => {
      const validRows = Array.from({ length: 19 }, (_, idx) => ({
        id: `valid-${idx + 1}`,
        author_name: `Cliente Verificado ${idx + 1}`,
        comment: `Excelente trabajo #${idx + 1}`,
        rating: 5,
        author_avatar: null,
        created_at: `2026-07-${String((idx % 28) + 1).padStart(2, "0")}T12:00:00.000Z`,
      }));

      mockOrder.mockResolvedValueOnce({
        data: [
          {
            id: "bad-1",
            author_name: "ツツ",
            comment: "spam",
            rating: 5,
            author_avatar: null,
            created_at: "2026-07-10T12:00:00.000Z",
          },
          {
            id: "bad-2",
            author_name: "  Pepa Pig ",
            comment: "spam",
            rating: 5,
            author_avatar: null,
            created_at: "2026-07-10T12:00:00.000Z",
          },
          {
            id: "bad-3",
            author_name: "Melisa López",
            comment: null,
            rating: 5,
            author_avatar: null,
            created_at: "2026-07-10T12:00:00.000Z",
          },
          {
            id: "bad-4",
            author_name: "Carlos Molina",
            comment: null,
            rating: 5,
            author_avatar: null,
            created_at: "2026-07-10T12:00:00.000Z",
          },
          {
            id: "bad-5",
            author_name: "Jackelline Lisseth Molina Villacorta",
            comment: null,
            rating: 5,
            author_avatar: null,
            created_at: "2026-07-10T12:00:00.000Z",
          },
          ...validRows,
        ],
        error: null,
      });

      const reviews = await getGoogleReviews();
      expect(reviews).toHaveLength(17);

      const authorNames = reviews.map((r) => r.author_name);
      expect(authorNames).not.toContain("ツツ");
      expect(authorNames).not.toContain("  Pepa Pig ");
      expect(authorNames).not.toContain("pepa pig");
      expect(authorNames).not.toContain("Melisa López");
      expect(authorNames).not.toContain("Carlos Molina");
      expect(authorNames).not.toContain("Jackelline Lisseth Molina Villacorta");
    });
  });

  describe("NapContacto & ContactoPage", () => {
    it("NapContacto displays Saturday 8:00 a.m. – 12:00 p.m., differentiated support/business emails, and @confeccionliss links", () => {
      const { container } = render(React.createElement(NapContacto));
      const text = container.textContent ?? "";

      expect(text).toContain("8:00 a.m. – 12:00 p.m.");
      expect(text).toContain("soporte@confeccionesliss.com");
      expect(text).toContain("negocios@confeccionesliss.com");

      const hrefs = screen
        .getAllByRole("link")
        .map((link) => link.getAttribute("href") ?? "");
      expect(hrefs).toContain("mailto:soporte@confeccionesliss.com");
      expect(hrefs).toContain("mailto:negocios@confeccionesliss.com");
      expect(
        hrefs.some((href) => href.includes("instagram.com/confeccionliss"))
      ).toBe(true);
      expect(
        hrefs.some((href) => href.includes("tiktok.com/@confeccionliss"))
      ).toBe(true);
    });

    it("ContactoPage displays Saturday 12:00 p.m., support/business emails, explicit no-reply notice redirecting to soporte@, and @confeccionliss", () => {
      const { container } = render(React.createElement(ContactoPage));
      const text = container.textContent ?? "";

      expect(text).toContain("8:00 a.m. – 12:00 p.m.");
      expect(text).toContain("soporte@confeccionesliss.com");
      expect(text).toContain("negocios@confeccionesliss.com");
      expect(text).toContain("notificaciones@confeccionesliss.com");
      expect(text).toMatch(/solo de envío.*no admite respuestas/i);
      expect(text).toContain("@confeccionliss");
    });
  });

  describe("src/lib/schemas.ts", () => {
    it("uses cutoffTime '17:00-06:00' (never '17:00-08:00') and Saturday 12:00 p.m. schedule in FAQ", () => {
      expect(SHIPPING_DETAILS_SV).toHaveLength(2);
      for (const detail of SHIPPING_DETAILS_SV) {
        expect(detail.deliveryTime.cutoffTime).toBe("17:00-06:00");
        expect(detail.deliveryTime.cutoffTime).not.toBe("17:00-08:00");
      }

      const locationFaq = schemaFAQ.mainEntity.find((item) =>
        item.name.includes("ubicados")
      );
      expect(locationFaq).toBeDefined();
      expect(locationFaq?.acceptedAnswer.text).toContain("12:00 p.m.");
    });
  });

  describe("Global hygiene & legal/links corporate email notices", () => {
    it("confirms zero deprecated email, wrong phone, '21 reseñas', '17:00-08:00', or 'Lunes a Sábado...5:00' across src/ and public/", () => {
      const rootDir = process.cwd();
      const files = [
        ...walkFiles(path.join(rootDir, "src")),
        ...walkFiles(path.join(rootDir, "public")),
      ].filter((file) => !file.endsWith("mockServiceWorker.js"));

      const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
        {
          label: "confeccionesliss.contacto@gmail.com",
          regex: /confeccionesliss\.contacto@gmail\.com/i,
        },
        { label: "50378063903", regex: /50378063903/ },
        { label: "21 reseñas", regex: /21 reseñas/i },
        { label: "17:00-08:00", regex: /17:00-08:00/ },
        {
          label: "Lunes a Sábado 8:00...5:00",
          regex: /Lunes a S[áa]bado[^.\n]*8:00[^.\n]*5:00/i,
        },
        {
          label: "Mo-Sa",
          regex: /Mo-Sa/i,
        },
      ];

      const violations: string[] = [];
      for (const filePath of files) {
        if (
          /\.(png|jpe?g|webp|avif|gif|ico|woff2?|ttf|eot|mp4|webm|pdf)$/i.test(
            filePath
          )
        ) {
          continue;
        }
        const content = fs.readFileSync(filePath, "utf8");
        const relPath = path.relative(rootDir, filePath).replace(/\\/g, "/");

        if (relPath !== "src/lib/googleReviewsService.ts") {
          if (/ツツ/.test(content)) {
            violations.push(`${relPath} matched "ツツ"`);
          }
          if (/pepa pig/i.test(content)) {
            violations.push(`${relPath} matched "pepa pig"`);
          }
        }

        for (const { label, regex } of forbiddenPatterns) {
          if (regex.test(content)) {
            violations.push(`${relPath} matched "${label}"`);
          }
        }
      }

      expect(violations).toEqual([]);
    });

    it("confirms dead code src/config/mediaKit.ts does not exist", () => {
      const mediaKitPath = path.resolve(
        process.cwd(),
        "src/config/mediaKit.ts"
      );
      expect(fs.existsSync(mediaKitPath)).toBe(false);
    });

    it("verifies legal/comunicaciones, legal/privacidad, legal/terminos, and LinksPageClient include official corporate emails and no-reply notice", () => {
      const comunicaciones = render(
        React.createElement(PoliticaComunicacionesPage)
      );
      const comunicacionesText = comunicaciones.container.textContent ?? "";
      expect(comunicacionesText).toContain("soporte@confeccionesliss.com");
      expect(comunicacionesText).toContain("negocios@confeccionesliss.com");
      expect(comunicacionesText).toContain(
        "notificaciones@confeccionesliss.com"
      );
      expect(comunicacionesText).toMatch(/no admite respuestas/i);

      const privacidad = render(React.createElement(PrivacidadPage));
      const privacidadText = privacidad.container.textContent ?? "";
      expect(privacidadText).toContain("soporte@confeccionesliss.com");
      expect(privacidadText).toContain("notificaciones@confeccionesliss.com");
      expect(privacidadText).toMatch(/no admite respuestas/i);

      const terminos = render(React.createElement(TerminosPage));
      const terminosText = terminos.container.textContent ?? "";
      expect(terminosText).toContain("soporte@confeccionesliss.com");
      expect(terminosText).toContain("negocios@confeccionesliss.com");
      expect(terminosText).toContain("notificaciones@confeccionesliss.com");
      expect(terminosText).toMatch(/no admite respuestas/i);

      const links = render(React.createElement(LinksPageClient));
      const linksText = links.container.textContent ?? "";
      expect(linksText).toContain("soporte@confeccionesliss.com");
      expect(linksText).toContain("negocios@confeccionesliss.com");
      expect(linksText).toContain("notificaciones@confeccionesliss.com");
      expect(linksText).toMatch(/no admite respuestas/i);
    });
  });
});
