import React from "react";
import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { mockPush, mockEnv } = vi.hoisted(() => ({
  mockPush: vi.fn(),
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
  usePathname: () => "/ayuda",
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

vi.mock("@/context/CartContext", () => ({
  useCart: () => ({
    items: [],
    totalItems: 0,
    totalPrice: 0,
    isCartOpen: false,
    setIsCartOpen: vi.fn(),
    addToCart: vi.fn(),
    removeFromCart: vi.fn(),
    updateQuantity: vi.fn(),
    clearCart: vi.fn(),
  }),
}));

vi.mock("@/context/FavoritesContext", () => ({
  useFavorites: () => ({
    favorites: [],
    isFavorite: () => false,
    toggleFavorite: vi.fn(),
  }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    showAuthModal: vi.fn(),
  }),
}));

import { AYUDA_CATEGORIES, TOTAL_AYUDA_QUESTIONS } from "@/data/ayuda";
import { CoberturaNacional } from "@/components/seo/CoberturaNacional";
import { ProfesionesMedicas } from "@/components/seo/ProfesionesMedicas";
import { ProductDetailClient } from "@/components/catalogo/ProductDetailClient";
import PoliticaEnviosPage from "@/app/(public)/legal/envios/page";
import * as seoData from "@/lib/seo-data";
import type { DbProduct } from "@/lib/productShared";
import type { CategoryConfig } from "@/data/types";

const MOCK_PRODUCT: DbProduct = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Scrub Médico Sincatex Antifluido",
  description: "Uniforme médico confeccionado en San Miguel.",
  short_description: "Scrub antifluido",
  price: 35,
  old_price: null,
  offer_ends_at: null,
  offer_starts_at: null,
  offer_type: null,
  category: "scrubs-dama",
  category_id: "cat-scrubs",
  tags: ["scrubs"],
  image_path: null,
  images: ["/images/categorias/scrubs.webp"],
  is_active: true,
  slug: "scrub-medico-sincatex",
  sector: "scrubs",
  tallas: ["S", "M", "L", "A la medida"],
  colores: [{ name: "Azul Marino", hex: "#143067" }],
  colores_label: "Colores disponibles",
  material: "Sincatex antifluido",
  caracteristicas: ["Tela resistente a fluidos", "Costura reforzada"],
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  price_by_size: { S: 35, M: 35, L: 38 },
  offer_by_size: null,
};

const MOCK_CATEGORY_CONFIG: CategoryConfig = {
  sector: "scrubs",
  title: "Scrubs Médicos",
  subtitle: "Scrubs",
  description: "Scrubs médicos en El Salvador.",
  seoDescription: "Scrubs médicos en El Salvador.",
  icon: "medical_services",
  heroGradient: "from-primary to-secondary",
  heroFeatures: [],
  trustFeatures: [],
  ctaBanner: {
    title: "Cotiza tus scrubs",
    description: "Atención personalizada",
    ctaText: "Cotizar",
    ctaHref: "/contacto",
  },
  filterGroups: [],
  categoryChips: [],
  hubImage: "/images/categorias/scrubs.webp",
  hubTagline: "Scrubs médicos",
};

describe("Tarea 3 — Limpieza SEO antispam y E-E-A-T en portada, /ayuda, ficha de producto y /legal/envios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("src/data/ayuda.ts", () => {
    it("curates TOTAL_AYUDA_QUESTIONS strictly between 25 and 35 (specifically 30) matching category sum", () => {
      const summedCount = AYUDA_CATEGORIES.reduce(
        (sum, category) => sum + category.questions.length,
        0
      );

      expect(TOTAL_AYUDA_QUESTIONS).toBe(summedCount);
      expect(TOTAL_AYUDA_QUESTIONS).toBeGreaterThanOrEqual(25);
      expect(TOTAL_AYUDA_QUESTIONS).toBeLessThanOrEqual(35);
      expect(TOTAL_AYUDA_QUESTIONS).toBe(30);
    });

    it('excludes the removed "busqueda-por-voz-y-ai" category', () => {
      const categoryIds = AYUDA_CATEGORIES.map((cat) => cat.id);
      expect(categoryIds).not.toContain("busqueda-por-voz-y-ai");
    });

    it("contains ZERO typo-capture spam, literal-search spam, or deprecated gmail address", () => {
      const forbiddenPatterns = [
        "Confeccion Liss",
        "Cofecciones Liss",
        "unifomes",
        "scrubs cerca de mí",
        "uniformes cerca de mí",
        "pijama quirúrgica",
        "traje de turno",
        "confeccionesliss.contacto@gmail.com",
      ];

      const fullFaqText = AYUDA_CATEGORIES.flatMap((cat) =>
        cat.questions.flatMap((q) => [q.question, q.answer])
      ).join("\n");

      for (const term of forbiddenPatterns) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        expect(
          new RegExp(escaped, "i").test(fullFaqText),
          `Expected ayuda FAQs not to contain "${term}"`
        ).toBe(false);
      }
    });
  });

  describe("CoberturaNacional", () => {
    it("renders Zona Oriental, Zona Central, Zona Occidental, and link to /legal/envios without municipality spam", () => {
      const { container } = render(React.createElement(CoberturaNacional));
      const text = container.textContent ?? "";

      expect(screen.getByText("Zona Oriental")).toBeInTheDocument();
      expect(screen.getByText("Zona Central")).toBeInTheDocument();
      expect(screen.getByText("Zona Occidental")).toBeInTheDocument();

      const enviosLink = screen
        .getAllByRole("link")
        .find((link) => link.getAttribute("href") === "/legal/envios");
      expect(enviosLink).toBeDefined();

      const removedMunicipalities = [
        "Meanguera del Golfo",
        "Chirilagua",
        "Ayutuxtepeque",
        "Masahuat",
        "Jucuarán",
        "Cuyultitán",
      ];

      for (const municipality of removedMunicipalities) {
        expect(text).not.toContain(municipality);
      }
    });
  });

  describe("ProfesionesMedicas", () => {
    it("renders the 3 specialty sections and links to /catalogo/scrubs and /catalogo/universidades without 28-profession list", () => {
      const { container } = render(React.createElement(ProfesionesMedicas));
      const text = container.textContent ?? "";

      expect(
        screen.getByText("Medicina y Especialidades Clínicas")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Enfermería y Atención Hospitalaria")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Odontología, Laboratorio y Estudiantes")
      ).toBeInTheDocument();

      const hrefs = screen
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"));
      expect(hrefs).toContain("/catalogo/scrubs");
      expect(hrefs).toContain("/catalogo/universidades");

      const removedProfessions = [
        "Anestesiólogos",
        "Optometristas",
        "Bomberos El Salvador",
        "Cruz Roja Salvadoreña",
      ];

      for (const profession of removedProfessions) {
        expect(text).not.toContain(profession);
      }
    });
  });

  describe("Dead code removal", () => {
    it("confirms src/components/seo/KeywordsSeoFooter.tsx does not exist on disk", () => {
      const keywordsFooterPath = path.resolve(
        process.cwd(),
        "src/components/seo/KeywordsSeoFooter.tsx"
      );
      expect(fs.existsSync(keywordsFooterPath)).toBe(false);
    });

    it("confirms src/lib/seo-data.ts does not export professions, geoZonaOriental, or geoRestoPais", () => {
      expect("professions" in seoData).toBe(false);
      expect("geoZonaOriental" in seoData).toBe(false);
      expect("geoRestoPais" in seoData).toBe(false);
    });
  });

  describe("ProductDetailClient", () => {
    it('renders "Información de confección, envío y garantía" with /legal/envios and /legal/garantia links', () => {
      render(
        React.createElement(ProductDetailClient, {
          product: MOCK_PRODUCT,
          config: MOCK_CATEGORY_CONFIG,
          relatedProducts: [],
          initialReviews: [],
          averageRating: 0,
          totalCount: 0,
        })
      );

      expect(
        screen.getByRole("heading", {
          name: "Información de confección, envío y garantía",
        })
      ).toBeInTheDocument();

      const hrefs = screen
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"));
      expect(hrefs).toContain("/legal/envios");
      expect(hrefs).toContain("/legal/garantia");
    });
  });

  describe("src/app/(public)/legal/envios/page.tsx", () => {
    it("renders GMT-06:00 (not GMT-08:00) and mentions Zona Oriental, Zona Central, and Zona Occidental", () => {
      const { container } = render(React.createElement(PoliticaEnviosPage));
      const text = container.textContent ?? "";

      expect(text).toContain("GMT-06:00");
      expect(text).not.toContain("GMT-08:00");
      expect(text).toContain("Zona Oriental");
      expect(text).toContain("Zona Central");
      expect(text).toContain("Zona Occidental");
    });
  });
});
