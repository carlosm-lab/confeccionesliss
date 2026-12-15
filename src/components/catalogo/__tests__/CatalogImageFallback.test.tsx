import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { CatalogProductCard } from "@/components/catalogo/CatalogProductCard";
import {
  getOptimizationFallbackSnapshot,
  resetOptimizationCircuitBreakerForTesting,
} from "@/lib/imageFallback";
import type { DbProduct } from "@/lib/productShared";

function createMockProduct(overrides: Partial<DbProduct> = {}): DbProduct {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Scrub Médico Antifluido",
    description: "Uniforme médico de alta durabilidad.",
    short_description: "Scrub antifluido",
    price: 29.99,
    old_price: null,
    offer_ends_at: null,
    offer_starts_at: null,
    offer_type: null,
    category: "salud-scrubs",
    category_id: "cat-1",
    tags: ["salud"],
    image_path: null,
    images: [
      "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub-antifluido.webp",
    ],
    is_active: true,
    slug: "scrub-medico-antifluido",
    sector: "salud",
    tallas: ["S", "M", "L"],
    colores: [{ name: "Azul Marino", hex: "#143067" }],
    colores_label: "Azul Marino",
    material: "Antifluido",
    caracteristicas: ["Transpirable"],
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    price_by_size: null,
    offer_by_size: null,
    ...overrides,
  };
}

function getRenderedSrc(img: HTMLElement): string {
  const raw = img.getAttribute("src") ?? "";
  return raw.startsWith(window.location.origin)
    ? raw.slice(window.location.origin.length)
    : raw;
}

describe("CatalogProductCard image fallback integration", () => {
  beforeEach(() => {
    resetOptimizationCircuitBreakerForTesting();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    resetOptimizationCircuitBreakerForTesting();
    vi.restoreAllMocks();
  });

  it("renders product card image via /_next/image in normal mode with card metadata", () => {
    const product = createMockProduct();
    render(<CatalogProductCard product={product} />);

    const img = screen.getByRole("img", { name: product.name });
    expect(img.getAttribute("src")).toContain("/_next/image");
    expect(img.getAttribute("src")).toContain(
      encodeURIComponent(product.images![0])
    );
    expect(img).toHaveAttribute("data-nimg", "fill");
    expect(img).toHaveClass("object-cover", "object-center");

    expect(
      screen.getByRole("heading", { name: product.name })
    ).toBeInTheDocument();
    expect(screen.getByText("$29.99")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Ver detalles de ${product.name}` })
    ).toHaveAttribute("href", "/catalogo/salud/scrub-medico-antifluido");
  });

  it("falls back to direct origin URL on HTTP 402 and trips breaker for subsequent catalog cards", async () => {
    const cancelSpy = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 402,
      body: { cancel: cancelSpy },
    } as unknown as Response);

    const firstProduct = createMockProduct();
    const secondProduct = createMockProduct({
      id: "22222222-2222-4222-8222-222222222222",
      name: "Gabacha Clínica Blanca",
      slug: "gabacha-clinica-blanca",
      images: [
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/gabacha-blanca.webp",
      ],
    });

    const { rerender } = render(<CatalogProductCard product={firstProduct} />);

    const firstImg = screen.getByRole("img", { name: firstProduct.name });
    fireEvent.error(firstImg);

    await waitFor(() => {
      expect(getOptimizationFallbackSnapshot()).toBe(true);
    });

    const recoveredImg = screen.getByRole("img", { name: firstProduct.name });
    expect(getRenderedSrc(recoveredImg)).toBe("/media/scrub-antifluido.webp");
    expect(recoveredImg.getAttribute("srcset")).toBeNull();
    expect(recoveredImg).toHaveAttribute("data-nimg", "fill");
    expect(recoveredImg).toHaveClass("object-cover", "object-center");

    rerender(
      <>
        <CatalogProductCard product={firstProduct} />
        <CatalogProductCard product={secondProduct} />
      </>
    );

    const secondImg = screen.getByRole("img", { name: secondProduct.name });
    expect(getRenderedSrc(secondImg)).toBe("/media/gabacha-blanca.webp");
    expect(secondImg.getAttribute("srcset")).toBeNull();
  });

  it("isolates non-402 image failure to the affected product card only", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 404,
      body: null,
    } as unknown as Response);

    const brokenProduct = createMockProduct({
      id: "33333333-3333-4333-8333-333333333333",
      name: "Camisa Polo Roto",
      slug: "camisa-polo-roto",
      images: ["/images/polo-roto.webp"],
    });
    const healthyProduct = createMockProduct({
      id: "44444444-4444-4444-8444-444444444444",
      name: "Camisa Polo Sana",
      slug: "camisa-polo-sana",
      images: ["/images/polo-sana.webp"],
    });

    render(
      <>
        <CatalogProductCard product={brokenProduct} />
        <CatalogProductCard product={healthyProduct} />
      </>
    );

    fireEvent.error(screen.getByRole("img", { name: brokenProduct.name }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    expect(getOptimizationFallbackSnapshot()).toBe(false);
    expect(
      getRenderedSrc(screen.getByRole("img", { name: brokenProduct.name }))
    ).toBe("/images/polo-roto.webp");
    expect(
      screen.getByRole("img", { name: healthyProduct.name }).getAttribute("src")
    ).toContain("/_next/image");
  });

  it("renders fallback icon cleanly when product has no images", () => {
    const emptyImageProduct = createMockProduct({
      name: "Uniforme Sin Foto",
      images: [],
      image_path: null,
    });

    render(<CatalogProductCard product={emptyImageProduct} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Uniforme Sin Foto" })
    ).toBeInTheDocument();
  });
});
