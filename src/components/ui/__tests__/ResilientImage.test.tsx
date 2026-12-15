import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { ImageProps } from "next/image";
// eslint-disable-next-line boundaries/dependencies -- Subject under test lives in ui/, which eslint-plugin-boundaries overlaps with components/
import { ResilientImage } from "@/components/ui/ResilientImage";
import {
  QUOTA_BYPASS_STORAGE_KEY,
  getOptimizationFallbackSnapshot,
  resetOptimizationCircuitBreakerForTesting,
} from "@/lib/imageFallback";

function getRenderedSrc(img: HTMLElement): string {
  const raw = img.getAttribute("src") ?? "";
  return raw.startsWith(window.location.origin)
    ? raw.slice(window.location.origin.length)
    : raw;
}

describe("ResilientImage", () => {
  const originSrc =
    "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub-azul.webp";
  const brandedOriginPath = "/media/scrub-azul.webp";

  beforeEach(() => {
    resetOptimizationCircuitBreakerForTesting();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    resetOptimizationCircuitBreakerForTesting();
    vi.restoreAllMocks();
  });

  it("renders /_next/image proxy URL in normal mode when optimization is active", () => {
    render(
      <ResilientImage
        src={originSrc}
        alt="Scrub médico azul"
        width={400}
        height={500}
        sizes="(max-width: 768px) 50vw, 320px"
        className="rounded-xl object-cover"
      />
    );

    const img = screen.getByRole("img", { name: "Scrub médico azul" });
    const renderedSrc = img.getAttribute("src") ?? "";

    expect(renderedSrc).toContain("/_next/image");
    expect(renderedSrc).toContain(encodeURIComponent(originSrc));
    expect(img.getAttribute("srcset")).toContain("/_next/image");
    expect(img).toHaveClass("rounded-xl", "object-cover");
    expect(img).toHaveAttribute("width", "400");
    expect(img).toHaveAttribute("height", "500");
  });

  it("swaps cleanly to direct origin src on /_next/image error without firing caller onError yet", async () => {
    const onErrorSpy = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 404,
      body: null,
    } as unknown as Response);

    render(
      <ResilientImage
        src={originSrc}
        alt="Gabacha clínica"
        width={400}
        height={500}
        className="object-cover object-center"
        onError={onErrorSpy}
      />
    );

    const initialImg = screen.getByRole("img", { name: "Gabacha clínica" });
    expect(initialImg.getAttribute("src")).toContain("/_next/image");

    fireEvent.error(initialImg);

    const fallbackImg = screen.getByRole("img", { name: "Gabacha clínica" });
    expect(getRenderedSrc(fallbackImg)).toBe(brandedOriginPath);
    expect(fallbackImg.getAttribute("srcset")).toBeNull();
    expect(fallbackImg).toHaveClass("object-cover", "object-center");
    expect(fallbackImg).toHaveAttribute("width", "400");
    expect(fallbackImg).toHaveAttribute("height", "500");
    expect(onErrorSpy).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });
  });

  it("trips the global circuit breaker on HTTP 402 so subsequent images immediately render direct origin", async () => {
    const cancelSpy = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 402,
      body: { cancel: cancelSpy },
    } as unknown as Response);

    const secondOriginSrc =
      "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/bata-blanca.webp";

    const { rerender } = render(
      <ResilientImage
        src={originSrc}
        alt="Primer uniforme"
        width={300}
        height={400}
      />
    );

    fireEvent.error(screen.getByRole("img", { name: "Primer uniforme" }));

    await waitFor(() => {
      expect(getOptimizationFallbackSnapshot()).toBe(true);
    });

    rerender(
      <>
        <ResilientImage
          src={originSrc}
          alt="Primer uniforme"
          width={300}
          height={400}
        />
        <ResilientImage
          src={secondOriginSrc}
          alt="Segundo uniforme"
          width={300}
          height={400}
        />
      </>
    );

    const secondImg = screen.getByRole("img", { name: "Segundo uniforme" });
    expect(getRenderedSrc(secondImg)).toBe("/media/bata-blanca.webp");
    expect(secondImg.getAttribute("srcset")).toBeNull();
  });

  it("isolates non-402 failures (e.g., 404) to the failing image without tripping the circuit breaker", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 404,
      body: null,
    } as unknown as Response);

    const healthySrc = "/images/uniforme-saludable.webp";

    render(
      <>
        <ResilientImage
          src="/images/uniforme-roto.webp"
          alt="Imagen rota"
          width={300}
          height={400}
        />
        <ResilientImage
          src={healthySrc}
          alt="Imagen sana"
          width={300}
          height={400}
        />
      </>
    );

    fireEvent.error(screen.getByRole("img", { name: "Imagen rota" }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    expect(getOptimizationFallbackSnapshot()).toBe(false);
    expect(
      getRenderedSrc(screen.getByRole("img", { name: "Imagen rota" }))
    ).toBe("/images/uniforme-roto.webp");
    expect(
      screen.getByRole("img", { name: "Imagen sana" }).getAttribute("src")
    ).toContain("/_next/image");
  });

  it("tries origin first, then fallbackSrc once, and fires props.onError once on terminal failure without looping", async () => {
    const onErrorSpy = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 402,
      body: null,
    } as unknown as Response);

    const fallbackSrc = "/images/placeholder-uniforme.webp";

    render(
      <ResilientImage
        src={originSrc}
        fallbackSrc={fallbackSrc}
        alt="Uniforme con respaldo"
        width={400}
        height={500}
        onError={onErrorSpy}
      />
    );

    // 1. Proxy /_next/image fails -> swaps to branded /media/* origin path
    fireEvent.error(screen.getByRole("img", { name: "Uniforme con respaldo" }));
    await waitFor(() => {
      expect(getOptimizationFallbackSnapshot()).toBe(true);
    });
    expect(
      getRenderedSrc(screen.getByRole("img", { name: "Uniforme con respaldo" }))
    ).toBe(brandedOriginPath);
    expect(onErrorSpy).not.toHaveBeenCalled();

    // 2. Direct origin fails -> swaps to fallbackSrc
    fireEvent.error(screen.getByRole("img", { name: "Uniforme con respaldo" }));
    expect(
      getRenderedSrc(screen.getByRole("img", { name: "Uniforme con respaldo" }))
    ).toBe(fallbackSrc);
    expect(onErrorSpy).not.toHaveBeenCalled();

    // 3. fallbackSrc fails -> fires caller onError once and stops changing src
    fireEvent.error(screen.getByRole("img", { name: "Uniforme con respaldo" }));
    expect(
      getRenderedSrc(screen.getByRole("img", { name: "Uniforme con respaldo" }))
    ).toBe(fallbackSrc);
    expect(onErrorSpy).toHaveBeenCalledTimes(1);
  });

  it("guards against infinite error loops when no fallbackSrc is provided", async () => {
    const onErrorSpy = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 404,
      body: null,
    } as unknown as Response);

    render(
      <ResilientImage
        src={originSrc}
        alt="Uniforme sin respaldo"
        width={400}
        height={500}
        onError={onErrorSpy}
      />
    );

    // 1. Proxy error -> switches to branded /media/* origin path
    fireEvent.error(screen.getByRole("img", { name: "Uniforme sin respaldo" }));
    expect(
      getRenderedSrc(screen.getByRole("img", { name: "Uniforme sin respaldo" }))
    ).toBe(brandedOriginPath);
    expect(onErrorSpy).not.toHaveBeenCalled();

    // 2. Direct origin error -> terminal failure fires caller onError once
    fireEvent.error(screen.getByRole("img", { name: "Uniforme sin respaldo" }));
    expect(
      getRenderedSrc(screen.getByRole("img", { name: "Uniforme sin respaldo" }))
    ).toBe(brandedOriginPath);
    expect(onErrorSpy).toHaveBeenCalledTimes(1);
  });

  it("handles StaticImport with fallbackSrc, implicit dimensions, and placeholder='blur' safely", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      status: 500,
      body: null,
    } as unknown as Response);

    const staticAsset: ImageProps["src"] = {
      src: "/_next/static/media/hero-uniformes.1234.webp",
      width: 1200,
      height: 800,
      blurDataURL:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    };
    const fallbackSrc = "/images/hero-fallback.webp";

    render(
      <ResilientImage
        src={staticAsset}
        fallbackSrc={fallbackSrc}
        placeholder="blur"
        alt="Hero estático"
      />
    );

    // 1. Proxy error -> direct staticAsset.src
    fireEvent.error(screen.getByRole("img", { name: "Hero estático" }));
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });
    const directImg = screen.getByRole("img", { name: "Hero estático" });
    expect(getRenderedSrc(directImg)).toBe(staticAsset.src);
    expect(directImg).toHaveAttribute("width", "1200");
    expect(directImg).toHaveAttribute("height", "800");

    // 2. Direct origin error -> string fallbackSrc without missing-dimension crash
    fireEvent.error(directImg);
    const secondaryImg = screen.getByRole("img", { name: "Hero estático" });
    expect(getRenderedSrc(secondaryImg)).toBe(fallbackSrc);
    expect(secondaryImg).toHaveAttribute("width", "1200");
    expect(secondaryImg).toHaveAttribute("height", "800");
  });

  it("bypasses optimization from the start for SVG, data:, and blob: sources", () => {
    render(
      <>
        <ResilientImage
          src="/images/brand/logo.SVG?v=2#mark"
          alt="Logo SVG"
          width={120}
          height={40}
        />
        <ResilientImage
          src="data:image/png;base64,iVBORw0KGgo="
          alt="Imagen data"
          width={40}
          height={40}
        />
        <ResilientImage
          src="blob:https://www.confeccionesliss.com/999"
          alt="Imagen blob"
          width={40}
          height={40}
        />
      </>
    );

    expect(getRenderedSrc(screen.getByRole("img", { name: "Logo SVG" }))).toBe(
      "/images/brand/logo.SVG?v=2#mark"
    );
    expect(
      screen.getByRole("img", { name: "Imagen data" }).getAttribute("src")
    ).toBe("data:image/png;base64,iVBORw0KGgo=");
    expect(
      screen.getByRole("img", { name: "Imagen blob" }).getAttribute("src")
    ).toBe("blob:https://www.confeccionesliss.com/999");
  });

  it("forwards ref to the underlying img element and keeps SSR snapshot false for hydration safety", () => {
    const ref = React.createRef<HTMLImageElement>();

    render(
      <ResilientImage
        ref={ref}
        src="/images/producto.webp"
        alt="Imagen con ref"
        fill
        sizes="100vw"
      />
    );

    expect(ref.current).toBeInstanceOf(HTMLImageElement);
    expect(ref.current?.alt).toBe("Imagen con ref");

    // Even when sessionStorage holds an active bypass TTL, SSR snapshot stays false
    // so server markup matches initial client hydration byte-for-byte.
    sessionStorage.setItem(
      QUOTA_BYPASS_STORAGE_KEY,
      String(Date.now() + 60_000)
    );
    const ssrHtml = renderToString(
      <ResilientImage
        src="/images/producto.webp"
        alt="Imagen SSR"
        width={400}
        height={400}
      />
    );

    expect(ssrHtml).toContain("/_next/image");
  });

  it("falls back to fallbackSrc when src is empty and fires onError once if fallbackSrc also errors", () => {
    const onError = vi.fn();

    render(
      <ResilientImage
        src=""
        fallbackSrc="/images/fallback.png"
        alt="Test"
        width={100}
        height={100}
        onError={onError}
      />
    );

    const img = screen.getByRole("img", { name: "Test" });
    fireEvent.error(img);

    const fallbackImg = screen.getByRole("img", { name: "Test" });
    expect(getRenderedSrc(fallbackImg)).toBe("/images/fallback.png");
    expect(onError).not.toHaveBeenCalled();

    fireEvent.error(fallbackImg);
    expect(getRenderedSrc(screen.getByRole("img", { name: "Test" }))).toBe(
      "/images/fallback.png"
    );
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
