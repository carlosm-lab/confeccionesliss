import type { ImageProps } from "next/image";

export const QUOTA_BYPASS_STORAGE_KEY = "cl_img_opt_bypass_until";
export const QUOTA_BYPASS_TTL_MS = 15 * 60 * 1000;

let circuitOpen = false;
let inFlightProbe: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((listener) => {
    listener();
  });
}

function getSafeSessionStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function normalizeImageSrc(src: ImageProps["src"]): string {
  if (typeof src === "string") {
    return src;
  }
  if (src && typeof src === "object") {
    if (
      "default" in src &&
      src.default &&
      typeof src.default.src === "string"
    ) {
      return src.default.src;
    }
    if ("src" in src && typeof src.src === "string") {
      return src.src;
    }
  }
  return "";
}

export function shouldBypassImageOptimization(src: ImageProps["src"]): boolean {
  const normalized = normalizeImageSrc(src);
  if (!normalized) {
    return true;
  }
  const lower = normalized.toLowerCase();
  if (lower.startsWith("data:") || lower.startsWith("blob:")) {
    return true;
  }
  const withoutHash = normalized.split("#")[0] ?? "";
  const pathname = (withoutHash.split("?")[0] ?? "").trim().toLowerCase();
  return pathname.endsWith(".svg");
}

export function isNextImageProxyUrl(url: string | null | undefined): boolean {
  return typeof url === "string" && url.includes("/_next/image");
}

export function subscribeOptimizationFallback(
  listener: () => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getOptimizationFallbackSnapshot(): boolean {
  return circuitOpen;
}

export function getOptimizationFallbackServerSnapshot(): boolean {
  return false;
}

export function syncCircuitBreakerFromStorage(): void {
  const storage = getSafeSessionStorage();
  if (!storage) {
    return;
  }
  try {
    const raw = storage.getItem(QUOTA_BYPASS_STORAGE_KEY);
    if (!raw) {
      return;
    }
    const expiresAt = Number(raw);
    if (Number.isFinite(expiresAt) && expiresAt > Date.now()) {
      if (!circuitOpen) {
        circuitOpen = true;
        notifyListeners();
      }
      return;
    }
    storage.removeItem(QUOTA_BYPASS_STORAGE_KEY);
  } catch {
    // Ignore sessionStorage errors (private browsing / restricted storage)
  }
}

export function tripOptimizationCircuitBreaker(): void {
  const wasOpen = circuitOpen;
  circuitOpen = true;
  const storage = getSafeSessionStorage();
  if (storage) {
    try {
      storage.setItem(
        QUOTA_BYPASS_STORAGE_KEY,
        String(Date.now() + QUOTA_BYPASS_TTL_MS)
      );
    } catch {
      // Ignore sessionStorage errors (private browsing / restricted storage)
    }
  }
  if (!wasOpen) {
    notifyListeners();
  }
}

export async function probeAndTripOnQuotaExceeded(
  proxyUrl: string
): Promise<boolean> {
  if (
    !isNextImageProxyUrl(proxyUrl) ||
    circuitOpen ||
    typeof window === "undefined" ||
    typeof fetch !== "function"
  ) {
    return false;
  }

  if (inFlightProbe) {
    return inFlightProbe;
  }

  inFlightProbe = (async () => {
    try {
      const res = await fetch(proxyUrl, {
        method: "GET",
        cache: "no-store",
      });
      await Promise.resolve(res.body?.cancel?.()).catch(() => {});
      if (res.status === 402) {
        tripOptimizationCircuitBreaker();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      inFlightProbe = null;
    }
  })();

  return inFlightProbe;
}

export function resetOptimizationCircuitBreakerForTesting(): void {
  circuitOpen = false;
  inFlightProbe = null;
  listeners.clear();
  const storage = getSafeSessionStorage();
  if (storage) {
    try {
      storage.removeItem(QUOTA_BYPASS_STORAGE_KEY);
    } catch {
      // Ignore sessionStorage errors
    }
  }
}
