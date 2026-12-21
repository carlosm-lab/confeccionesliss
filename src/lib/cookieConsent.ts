export const COOKIE_CONSENT_STORAGE_KEY = "__liss_cookie_consent__";
export const COOKIE_CONSENT_UPDATED_EVENT = "liss_cookie_consent_updated";
export const OPEN_COOKIE_PREFERENCES_EVENT = "liss_open_cookie_preferences";
export const COOKIE_CONSENT_VERSION = 2;

export type ConsentStatus = "unset" | "accepted" | "declined" | "custom";

export interface CookieConsentPreferences {
  version: number;
  status: ConsentStatus;
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string | null;
}

const UNSET_PREFERENCES: CookieConsentPreferences = {
  version: COOKIE_CONSENT_VERSION,
  status: "unset",
  essential: true,
  analytics: false,
  marketing: false,
  updatedAt: null,
};

function createUnsetPreferences(): CookieConsentPreferences {
  return { ...UNSET_PREFERENCES };
}

function normalizeStatus(
  analytics: boolean,
  marketing: boolean
): ConsentStatus {
  if (analytics && marketing) return "accepted";
  if (!analytics && !marketing) return "declined";
  return "custom";
}

function parseCookieConsent(raw: string | null): CookieConsentPreferences {
  if (!raw) {
    return createUnsetPreferences();
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return createUnsetPreferences();
  }

  // Invalidar el formato legado v1 ("accepted") para exigir consentimiento granular explícito v2
  if (trimmed === "accepted") {
    return createUnsetPreferences();
  }

  if (trimmed === "declined") {
    return {
      version: COOKIE_CONSENT_VERSION,
      status: "declined",
      essential: true,
      analytics: false,
      marketing: false,
      updatedAt: null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return createUnsetPreferences();
    }

    const record = parsed as Record<string, unknown>;
    if (
      typeof record.analytics !== "boolean" ||
      typeof record.marketing !== "boolean"
    ) {
      return createUnsetPreferences();
    }

    const analytics = record.analytics;
    const marketing = record.marketing;
    const version =
      typeof record.version === "number" && Number.isFinite(record.version)
        ? record.version
        : COOKIE_CONSENT_VERSION;
    const updatedAt =
      typeof record.updatedAt === "string" && record.updatedAt.trim().length > 0
        ? record.updatedAt
        : null;

    return {
      version,
      status: normalizeStatus(analytics, marketing),
      essential: true,
      analytics,
      marketing,
      updatedAt,
    };
  } catch {
    return createUnsetPreferences();
  }
}

export function hasConsentChoice(prefs: CookieConsentPreferences): boolean {
  return prefs.status !== "unset";
}

export function readCookieConsent(): CookieConsentPreferences {
  if (typeof window === "undefined") {
    return createUnsetPreferences();
  }

  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    return parseCookieConsent(raw);
  } catch {
    return createUnsetPreferences();
  }
}

type WindowWithTrackers = Window &
  Record<string, unknown> & {
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) | undefined;
    _fbq?: unknown;
    renderOptIn?: (() => void) | undefined;
    merchantwidget?: unknown;
  };

function extractGaIdFromScriptSrc(src: string): string | null {
  try {
    const parsed = new URL(src, window.location.origin);
    const id = parsed.searchParams.get("id");
    return id ? id.trim() : null;
  } catch {
    const match = /[?&]id=([^&#]+)/i.exec(src);
    return match ? decodeURIComponent(match[1]).trim() : null;
  }
}

function removeMatchingElements(selectors: string[]): void {
  if (typeof document === "undefined") return;

  for (const selector of selectors) {
    try {
      const nodes = document.querySelectorAll(selector);
      nodes.forEach((node) => {
        try {
          node.parentNode?.removeChild(node);
        } catch {
          // noop
        }
      });
    } catch {
      // noop
    }
  }
}

function expireCookies(cookieNames: string[], prefixes: string[] = []): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;

  const namesToDelete = new Set<string>(cookieNames);

  try {
    const rawCookies = document.cookie ? document.cookie.split(";") : [];
    for (const pair of rawCookies) {
      const eqIdx = pair.indexOf("=");
      const name = (eqIdx >= 0 ? pair.slice(0, eqIdx) : pair).trim();
      if (!name) continue;
      if (
        cookieNames.includes(name) ||
        prefixes.some((prefix) => name.startsWith(prefix))
      ) {
        namesToDelete.add(name);
      }
    }
  } catch {
    // noop
  }

  const domains = new Set<string>([
    "confeccionesliss.com",
    ".confeccionesliss.com",
  ]);
  try {
    const hostname = window.location.hostname;
    if (hostname) {
      domains.add(hostname);
      if (!hostname.startsWith(".")) {
        domains.add(`.${hostname}`);
      }
    }
  } catch {
    // noop
  }

  for (const name of namesToDelete) {
    try {
      document.cookie = `${name}=; Max-Age=0; path=/`;
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=/`;
      for (const domain of domains) {
        document.cookie = `${name}=; Max-Age=0; path=/; domain=${domain}`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=/; domain=${domain}`;
      }
    } catch {
      // noop
    }
  }
}

function revokeSignalsAndCookies(options?: {
  analytics?: boolean;
  marketing?: boolean;
  gaId?: string;
}): void {
  if (typeof window === "undefined") return;

  const win = window as unknown as WindowWithTrackers;
  const shouldCleanAnalytics = options?.analytics !== true;
  const shouldCleanMarketing = options?.marketing !== true;

  if (shouldCleanAnalytics) {
    const gaIds = new Set<string>();
    if (options?.gaId && options.gaId.trim()) {
      gaIds.add(options.gaId.trim());
    }

    if (typeof document !== "undefined") {
      try {
        const gaScripts = document.querySelectorAll<HTMLScriptElement>(
          'script[src*="googletagmanager.com/gtag/js"]'
        );
        gaScripts.forEach((scriptEl) => {
          const src = scriptEl.getAttribute("src");
          if (!src) return;
          const id = extractGaIdFromScriptSrc(src);
          if (id) gaIds.add(id);
        });
      } catch {
        // noop
      }
    }

    for (const id of gaIds) {
      try {
        win[`ga-disable-${id}`] = true;
      } catch {
        // noop
      }
    }

    if (typeof win.gtag === "function") {
      try {
        win.gtag("consent", "update", { analytics_storage: "denied" });
      } catch {
        // noop
      }
    }

    try {
      win.renderOptIn = undefined;
      win.merchantwidget = undefined;
    } catch {
      // noop
    }

    expireCookies(["_ga", "_gid", "_gat", "_gcl_"], ["_ga_", "_gat_", "_gcl_"]);
  }

  if (shouldCleanMarketing) {
    if (typeof win.fbq === "function") {
      try {
        win.fbq("consent", "revoke");
      } catch {
        // noop
      }
    }

    if (typeof win.gtag === "function") {
      try {
        win.gtag("consent", "update", {
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
      } catch {
        // noop
      }
    }

    try {
      win.fbq = undefined;
      win._fbq = undefined;
    } catch {
      // noop
    }

    expireCookies(["_fbp", "_fbc", "fr"]);
  }
}

function removeTrackedDomElements(options?: {
  analytics?: boolean;
  marketing?: boolean;
}): void {
  if (typeof document === "undefined") return;

  const shouldCleanAnalytics = options?.analytics !== true;
  const shouldCleanMarketing = options?.marketing !== true;

  if (shouldCleanAnalytics) {
    removeMatchingElements([
      'script[src*="googletagmanager.com/gtag/js"]',
      "script#ga-init",
      "script#merchantWidgetScript",
      'script[src*="merchantwidget.js"]',
      "script#google-customer-reviews-opt-in",
      'script[src*="apis.google.com/js/platform.js"]',
      'iframe[src*="merchantwidget"]',
      '[id*="merchantwidget"]',
      'iframe[src*="merchantverse"]',
      '[id*="merchantverse"]',
    ]);
  }

  if (shouldCleanMarketing) {
    removeMatchingElements([
      "script#meta-pixel-init",
      'script[src*="connect.facebook.net"]',
    ]);
  }
}

export function cleanupNonEssentialTracking(options?: {
  analytics?: boolean;
  marketing?: boolean;
  gaId?: string;
}): void {
  if (typeof window === "undefined") return;

  revokeSignalsAndCookies(options);
  removeTrackedDomElements(options);
}

export function saveCookieConsent({
  analytics,
  marketing,
}: {
  analytics: boolean;
  marketing: boolean;
}): CookieConsentPreferences {
  const nextAnalytics = Boolean(analytics);
  const nextMarketing = Boolean(marketing);
  const prefs: CookieConsentPreferences = {
    version: COOKIE_CONSENT_VERSION,
    status: normalizeStatus(nextAnalytics, nextMarketing),
    essential: true,
    analytics: nextAnalytics,
    marketing: nextMarketing,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify(prefs)
      );
    } catch {
      // noop
    }

    if (nextAnalytics) {
      const win = window as unknown as Record<string, unknown>;
      try {
        for (const key of Object.keys(win)) {
          if (key.startsWith("ga-disable-")) {
            win[key] = false;
          }
        }
      } catch {
        // noop
      }
    }

    if (!nextAnalytics || !nextMarketing) {
      revokeSignalsAndCookies({
        analytics: nextAnalytics,
        marketing: nextMarketing,
      });
    }

    try {
      window.dispatchEvent(new Event(COOKIE_CONSENT_UPDATED_EVENT));
    } catch {
      // noop
    }

    if (!nextAnalytics || !nextMarketing) {
      window.setTimeout(() => {
        removeTrackedDomElements({
          analytics: nextAnalytics,
          marketing: nextMarketing,
        });
      }, 0);
    }
  }

  return prefs;
}

export function revokeCookieConsent(): CookieConsentPreferences {
  return saveCookieConsent({ analytics: false, marketing: false });
}

export function openCookiePreferences(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(OPEN_COOKIE_PREFERENCES_EVENT));
  } catch {
    // noop
  }
}
