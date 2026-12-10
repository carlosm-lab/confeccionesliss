import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { ImageProps } from "next/image";
import {
  QUOTA_BYPASS_STORAGE_KEY,
  QUOTA_BYPASS_TTL_MS,
  normalizeImageSrc,
  shouldBypassImageOptimization,
  isNextImageProxyUrl,
  subscribeOptimizationFallback,
  getOptimizationFallbackSnapshot,
  getOptimizationFallbackServerSnapshot,
  syncCircuitBreakerFromStorage,
  tripOptimizationCircuitBreaker,
  probeAndTripOnQuotaExceeded,
  resetOptimizationCircuitBreakerForTesting,
} from "@/lib/imageFallback";

describe("imageFallback", () => {
  beforeEach(() => {
    resetOptimizationCircuitBreakerForTesting();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    resetOptimizationCircuitBreakerForTesting();
    vi.restoreAllMocks();
  });

  describe("normalizeImageSrc", () => {
    it("returns string sources as-is", () => {
      expect(normalizeImageSrc("/images/logo.webp")).toBe("/images/logo.webp");
      expect(
        normalizeImageSrc(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub.webp"
        )
      ).toBe(
        "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/scrub.webp"
      );
    });

    it("extracts src from StaticImageData", () => {
      const staticImg: ImageProps["src"] = {
        src: "/_next/static/media/hero.abc123.webp",
        width: 1200,
        height: 800,
      };
      expect(normalizeImageSrc(staticImg)).toBe(
        "/_next/static/media/hero.abc123.webp"
      );
    });

    it("extracts src from StaticRequire ({ default: StaticImageData })", () => {
      const staticReq: ImageProps["src"] = {
        default: {
          src: "/_next/static/media/banner.def456.png",
          width: 800,
          height: 400,
        },
      };
      expect(normalizeImageSrc(staticReq)).toBe(
        "/_next/static/media/banner.def456.png"
      );
    });

    it("returns empty string for empty or invalid sources", () => {
      expect(normalizeImageSrc("")).toBe("");
      expect(normalizeImageSrc({} as ImageProps["src"])).toBe("");
      expect(normalizeImageSrc(null as unknown as ImageProps["src"])).toBe("");
      expect(normalizeImageSrc(undefined as unknown as ImageProps["src"])).toBe(
        ""
      );
    });
  });

  describe("shouldBypassImageOptimization", () => {
    it("bypasses empty, data:, and blob: URLs", () => {
      expect(shouldBypassImageOptimization("")).toBe(true);
      expect(
        shouldBypassImageOptimization("data:image/png;base64,iVBORw0KGgo=")
      ).toBe(true);
      expect(
        shouldBypassImageOptimization("blob:https://www.confeccionesliss.com/1")
      ).toBe(true);
    });

    it("bypasses .svg URLs regardless of query, hash, or casing", () => {
      expect(shouldBypassImageOptimization("/images/brand/logo.svg")).toBe(
        true
      );
      expect(shouldBypassImageOptimization("/images/brand/logo.svg?v=2")).toBe(
        true
      );
      expect(shouldBypassImageOptimization("/images/brand/logo.svg#icon")).toBe(
        true
      );
      expect(
        shouldBypassImageOptimization("/images/brand/logo.svg?v=2#icon")
      ).toBe(true);
      expect(
        shouldBypassImageOptimization("https://example.com/assets/LOGO.SVG?a=1")
      ).toBe(true);
      expect(
        shouldBypassImageOptimization({
          src: "/_next/static/media/badge.1234.svg",
          width: 48,
          height: 48,
        })
      ).toBe(true);
    });

    it("does not bypass normal raster URLs (.webp, .jpg, https)", () => {
      expect(shouldBypassImageOptimization("/images/uniforme.webp")).toBe(
        false
      );
      expect(shouldBypassImageOptimization("/images/uniforme.jpg?w=400")).toBe(
        false
      );
      expect(
        shouldBypassImageOptimization(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/bata.webp"
        )
      ).toBe(false);
      expect(shouldBypassImageOptimization("/svg-folder/photo.png")).toBe(
        false
      );
    });
  });

  describe("isNextImageProxyUrl", () => {
    it("identifies relative and absolute /_next/image URLs", () => {
      expect(isNextImageProxyUrl("/_next/image?url=%2Fa.webp&w=750&q=75")).toBe(
        true
      );
      expect(
        isNextImageProxyUrl(
          "https://www.confeccionesliss.com/_next/image?url=%2Fa.webp&w=750&q=75"
        )
      ).toBe(true);
    });

    it("returns false for non-proxy URLs and empty values", () => {
      expect(isNextImageProxyUrl("/images/a.webp")).toBe(false);
      expect(
        isNextImageProxyUrl(
          "https://cvbdqsxjfrbwovzpydng.supabase.co/storage/v1/object/public/product-images/a.webp"
        )
      ).toBe(false);
      expect(isNextImageProxyUrl("")).toBe(false);
      expect(isNextImageProxyUrl(null)).toBe(false);
      expect(isNextImageProxyUrl(undefined)).toBe(false);
    });
  });

  describe("circuit breaker store", () => {
    it("starts closed on client and always returns false on server snapshot", () => {
      expect(getOptimizationFallbackSnapshot()).toBe(false);
      expect(getOptimizationFallbackServerSnapshot()).toBe(false);

      tripOptimizationCircuitBreaker();

      expect(getOptimizationFallbackSnapshot()).toBe(true);
      expect(getOptimizationFallbackServerSnapshot()).toBe(false);
    });

    it("trips breaker, stores TTL in sessionStorage, and notifies subscribers", () => {
      const listener = vi.fn();
      const unsubscribe = subscribeOptimizationFallback(listener);

      const before = Date.now();
      tripOptimizationCircuitBreaker();
      const after = Date.now();

      expect(getOptimizationFallbackSnapshot()).toBe(true);
      expect(listener).toHaveBeenCalledTimes(1);

      const storedRaw = sessionStorage.getItem(QUOTA_BYPASS_STORAGE_KEY);
      expect(storedRaw).not.toBeNull();
      const storedUntil = Number(storedRaw);
      expect(storedUntil).toBeGreaterThanOrEqual(before + QUOTA_BYPASS_TTL_MS);
      expect(storedUntil).toBeLessThanOrEqual(after + QUOTA_BYPASS_TTL_MS);

      unsubscribe();
      resetOptimizationCircuitBreakerForTesting();
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it("syncs active TTL from sessionStorage and notifies subscribers", () => {
      const listener = vi.fn();
      const unsubscribe = subscribeOptimizationFallback(listener);

      sessionStorage.setItem(
        QUOTA_BYPASS_STORAGE_KEY,
        String(Date.now() + 60_000)
      );
      syncCircuitBreakerFromStorage();

      expect(getOptimizationFallbackSnapshot()).toBe(true);
      expect(listener).toHaveBeenCalledTimes(1);
      unsubscribe();
    });

    it("ignores expired or invalid TTL in sessionStorage", () => {
      const listener = vi.fn();
      const unsubscribe = subscribeOptimizationFallback(listener);

      sessionStorage.setItem(
        QUOTA_BYPASS_STORAGE_KEY,
        String(Date.now() - 5_000)
      );
      syncCircuitBreakerFromStorage();
      expect(getOptimizationFallbackSnapshot()).toBe(false);
      expect(listener).not.toHaveBeenCalled();

      sessionStorage.setItem(QUOTA_BYPASS_STORAGE_KEY, "not-a-timestamp");
      syncCircuitBreakerFromStorage();
      expect(getOptimizationFallbackSnapshot()).toBe(false);
      expect(listener).not.toHaveBeenCalled();

      unsubscribe();
    });

    it("handles sessionStorage errors safely without throwing", () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("SecurityError: storage disabled");
      });
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });

      expect(() => syncCircuitBreakerFromStorage()).not.toThrow();
      expect(getOptimizationFallbackSnapshot()).toBe(false);

      expect(() => tripOptimizationCircuitBreaker()).not.toThrow();
      expect(getOptimizationFallbackSnapshot()).toBe(true);
    });

    it("does not throw when accessing window.sessionStorage getter throws SecurityError", () => {
      const originalDescriptor = Object.getOwnPropertyDescriptor(
        window,
        "sessionStorage"
      );

      Object.defineProperty(window, "sessionStorage", {
        configurable: true,
        get() {
          throw new DOMException("Access denied", "SecurityError");
        },
      });

      try {
        expect(() => syncCircuitBreakerFromStorage()).not.toThrow();
        expect(getOptimizationFallbackSnapshot()).toBe(false);

        expect(() => tripOptimizationCircuitBreaker()).not.toThrow();
        expect(getOptimizationFallbackSnapshot()).toBe(true);

        expect(() => resetOptimizationCircuitBreakerForTesting()).not.toThrow();
        expect(getOptimizationFallbackSnapshot()).toBe(false);
      } finally {
        if (originalDescriptor) {
          Object.defineProperty(window, "sessionStorage", originalDescriptor);
        }
      }
    });
  });

  describe("probeAndTripOnQuotaExceeded", () => {
    const proxyUrl = "/_next/image?url=%2Fuploads%2Fscrub.webp&w=750&q=75";

    it("trips breaker and returns true on HTTP 402", async () => {
      const cancelSpy = vi.fn().mockResolvedValue(undefined);
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
        status: 402,
        body: { cancel: cancelSpy },
      } as unknown as Response);

      const tripped = await probeAndTripOnQuotaExceeded(proxyUrl);

      expect(tripped).toBe(true);
      expect(getOptimizationFallbackSnapshot()).toBe(true);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(fetchSpy).toHaveBeenCalledWith(proxyUrl, {
        method: "GET",
        cache: "no-store",
      });
      expect(cancelSpy).toHaveBeenCalledTimes(1);
    });

    it("does NOT trip breaker and returns false on HTTP 404 or 500", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValueOnce({
          status: 404,
          body: null,
        } as unknown as Response)
        .mockResolvedValueOnce({
          status: 500,
          body: null,
        } as unknown as Response);

      const res404 = await probeAndTripOnQuotaExceeded(proxyUrl);
      expect(res404).toBe(false);
      expect(getOptimizationFallbackSnapshot()).toBe(false);

      const res500 = await probeAndTripOnQuotaExceeded(proxyUrl);
      expect(res500).toBe(false);
      expect(getOptimizationFallbackSnapshot()).toBe(false);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("ignores non-proxy URLs without calling fetch", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");

      expect(await probeAndTripOnQuotaExceeded("/images/scrub.webp")).toBe(
        false
      );
      expect(await probeAndTripOnQuotaExceeded("")).toBe(false);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(getOptimizationFallbackSnapshot()).toBe(false);
    });

    it("deduplicates concurrent probes into a single fetch call", async () => {
      let resolveFetch!: (res: Response) => void;
      const pendingResponse = new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      });
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockReturnValue(pendingResponse);

      const p1 = probeAndTripOnQuotaExceeded(proxyUrl);
      const p2 = probeAndTripOnQuotaExceeded(proxyUrl);
      const p3 = probeAndTripOnQuotaExceeded(
        "/_next/image?url=%2Fuploads%2Fother.webp&w=480&q=75"
      );

      expect(fetchSpy).toHaveBeenCalledTimes(1);

      resolveFetch({
        status: 402,
        body: { cancel: vi.fn().mockResolvedValue(undefined) },
      } as unknown as Response);

      const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
      expect(r1).toBe(true);
      expect(r2).toBe(true);
      expect(r3).toBe(true);
      expect(getOptimizationFallbackSnapshot()).toBe(true);
    });

    it("resets inFlightProbe in finally when fetch fails, allowing future probes", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockRejectedValueOnce(new Error("Network failure"))
        .mockResolvedValueOnce({
          status: 402,
          body: { cancel: vi.fn().mockResolvedValue(undefined) },
        } as unknown as Response);

      const firstOutcome = await probeAndTripOnQuotaExceeded(proxyUrl).catch(
        () => false
      );
      expect(firstOutcome).toBe(false);
      expect(getOptimizationFallbackSnapshot()).toBe(false);

      const secondOutcome = await probeAndTripOnQuotaExceeded(proxyUrl);
      expect(secondOutcome).toBe(true);
      expect(getOptimizationFallbackSnapshot()).toBe(true);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
  });
});
