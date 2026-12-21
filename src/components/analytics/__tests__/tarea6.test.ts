import React from "react";
import fs from "node:fs";
import path from "node:path";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const { mockPush, mockEnv, searchParamsState } = vi.hoisted(() => ({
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
    NEXT_PUBLIC_GOOGLE_MERCHANT_ID: "5773588467",
  },
  searchParamsState: {
    query: "order_id=ORD-1&email=cliente@ejemplo.com",
  },
}));

vi.mock("@/env", () => ({
  env: mockEnv,
}));

vi.mock("next/script", () => ({
  default: ({
    id,
    src,
    strategy: _strategy,
    onLoad: _onLoad,
    children,
  }: {
    id?: string;
    src?: string;
    strategy?: string;
    onLoad?: () => void;
    children?: React.ReactNode;
  }) =>
    React.createElement(
      "script",
      {
        "data-testid": id ?? src ?? "next-script",
        id,
        src,
      },
      children
    ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/confirmacion-pedido",
  useSearchParams: () => new URLSearchParams(searchParamsState.query),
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

import {
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_CONSENT_UPDATED_EVENT,
  COOKIE_CONSENT_VERSION,
  OPEN_COOKIE_PREFERENCES_EVENT,
  cleanupNonEssentialTracking,
  readCookieConsent,
  revokeCookieConsent,
  saveCookieConsent,
} from "@/lib/cookieConsent";
import { AnalyticsScripts } from "@/components/analytics/AnalyticsScripts";
import { GoogleCustomerReviewsOptIn } from "@/components/analytics/GoogleCustomerReviewsOptIn";
import { ConfirmacionPedidoClient } from "@/app/(public)/confirmacion-pedido/ConfirmacionPedidoClient";
import { CookieBanner } from "@/components/ui/CookieBanner";
import { CookiePreferencesPanel } from "@/components/legal/CookiePreferencesPanel";
import * as PrivacidadModule from "@/app/(public)/legal/privacidad/page";
import * as CookiesModule from "@/app/(public)/legal/cookies/page";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => {
      store.clear();
    },
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

type MutableWindow = Window &
  Record<string, unknown> & {
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) | undefined;
    _fbq?: unknown;
    dataLayer?: unknown[];
  };

function resetWindowGlobalsAndDom() {
  const win = window as unknown as MutableWindow;

  for (const key of Object.keys(win)) {
    if (key.startsWith("ga-disable-")) {
      delete win[key];
    }
  }

  delete win.gtag;
  delete win.fbq;
  delete win._fbq;
  delete win.renderOptIn;
  delete win.gapi;
  delete win.merchantwidget;
  delete win.dataLayer;

  document
    .querySelectorAll(
      "script, iframe[src*='merchantwidget'], [id*='merchantwidget']"
    )
    .forEach((node) => {
      node.parentNode?.removeChild(node);
    });

  for (const cookieName of [
    "_ga",
    "_ga_TEST123",
    "_gid",
    "_gat",
    "_gcl_au",
    "_fbp",
    "_fbc",
    "fr",
  ]) {
    document.cookie = `${cookieName}=; Max-Age=0; path=/`;
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=/`;
  }
}

describe("Tarea 6 — Consentimiento granular, bloqueo previo de scripts, limpieza en sesión y coherencia legal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParamsState.query = "order_id=ORD-1&email=cliente@ejemplo.com";

    const ls = createMemoryStorage();
    const ss = createMemoryStorage();
    vi.stubGlobal("localStorage", ls);
    vi.stubGlobal("sessionStorage", ss);
    Object.defineProperty(window, "localStorage", {
      value: ls,
      configurable: true,
    });
    Object.defineProperty(window, "sessionStorage", {
      value: ss,
      configurable: true,
    });

    resetWindowGlobalsAndDom();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    resetWindowGlobalsAndDom();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("cookieConsent.ts", () => {
    it("readCookieConsent handles null, corrupt JSON, legacy accepted/declined, and mixed v2 JSON from localStorage", () => {
      window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
      expect(readCookieConsent()).toEqual({
        version: COOKIE_CONSENT_VERSION,
        status: "unset",
        essential: true,
        analytics: false,
        marketing: false,
        updatedAt: null,
      });

      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, "");
      expect(readCookieConsent()).toMatchObject({
        status: "unset",
        analytics: false,
        marketing: false,
      });

      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, "{corrupt-json");
      expect(readCookieConsent()).toMatchObject({
        status: "unset",
        analytics: false,
        marketing: false,
      });

      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, "[]");
      expect(readCookieConsent()).toMatchObject({
        status: "unset",
        analytics: false,
        marketing: false,
      });

      window.localStorage.setItem(
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify({ analytics: "true", marketing: 1 })
      );
      expect(readCookieConsent()).toMatchObject({
        status: "unset",
        analytics: false,
        marketing: false,
      });

      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, "accepted");
      expect(readCookieConsent()).toEqual({
        version: COOKIE_CONSENT_VERSION,
        status: "unset",
        essential: true,
        analytics: false,
        marketing: false,
        updatedAt: null,
      });

      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, "declined");
      expect(readCookieConsent()).toEqual({
        version: COOKIE_CONSENT_VERSION,
        status: "declined",
        essential: true,
        analytics: false,
        marketing: false,
        updatedAt: null,
      });

      window.localStorage.setItem(
        COOKIE_CONSENT_STORAGE_KEY,
        JSON.stringify({
          version: 2,
          status: "accepted", // debe normalizarse según booleanos
          analytics: true,
          marketing: false,
          updatedAt: "2026-07-01T10:00:00.000Z",
        })
      );
      expect(readCookieConsent()).toEqual({
        version: 2,
        status: "custom",
        essential: true,
        analytics: true,
        marketing: false,
        updatedAt: "2026-07-01T10:00:00.000Z",
      });
    });

    it("saveCookieConsent and revokeCookieConsent persist preferences, dispatch COOKIE_CONSENT_UPDATED_EVENT, and clean up active tracking in session", async () => {
      const updatedListener = vi.fn();
      window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, updatedListener);

      const saved = saveCookieConsent({ analytics: true, marketing: true });
      expect(saved.status).toBe("accepted");
      expect(saved.essential).toBe(true);
      expect(saved.analytics).toBe(true);
      expect(saved.marketing).toBe(true);
      expect(typeof saved.updatedAt).toBe("string");
      expect(updatedListener).toHaveBeenCalledTimes(1);

      const rawStored = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
      expect(rawStored).not.toBeNull();
      expect(readCookieConsent()).toEqual(saved);

      // Simular scripts, globals y cookies de sesión activas
      const gaScript = document.createElement("script");
      gaScript.src = "https://www.googletagmanager.com/gtag/js?id=G-TEST12345";
      const gaInit = document.createElement("script");
      gaInit.id = "ga-init";
      const metaInit = document.createElement("script");
      metaInit.id = "meta-pixel-init";
      const metaExt = document.createElement("script");
      metaExt.src = "https://connect.facebook.net/en_US/fbevents.js";
      const merchantScript = document.createElement("script");
      merchantScript.id = "merchantWidgetScript";
      merchantScript.src =
        "https://www.gstatic.com/shopping/merchant/merchantwidget.js";
      const merchantIframe = document.createElement("iframe");
      merchantIframe.src = "https://www.gstatic.com/merchantwidget/frame";
      const merchantverseIframe = document.createElement("iframe");
      merchantverseIframe.src =
        "https://www.google.com/shopping/merchantverse/widget?merchant_id=5773588467";
      const optInScript = document.createElement("script");
      optInScript.id = "google-customer-reviews-opt-in";
      optInScript.src =
        "https://apis.google.com/js/platform.js?onload=renderOptIn";

      document.head.append(
        gaScript,
        gaInit,
        metaInit,
        metaExt,
        merchantScript,
        optInScript
      );
      document.body.append(merchantIframe, merchantverseIframe);

      const win = window as unknown as MutableWindow;
      const gtagMock = vi.fn();
      const fbqMock = vi.fn();
      win.gtag = gtagMock;
      win.fbq = fbqMock;
      win._fbq = fbqMock;
      win.renderOptIn = vi.fn();
      win.merchantwidget = { start: vi.fn() };

      document.cookie = "_ga=GA1.2.123456.789; path=/";
      document.cookie = "_fbp=fb.1.1700000000.999; path=/";
      expect(document.cookie).toContain("_ga=");
      expect(document.cookie).toContain("_fbp=");

      const revoked = revokeCookieConsent();

      expect(revoked.status).toBe("declined");
      expect(revoked.analytics).toBe(false);
      expect(revoked.marketing).toBe(false);
      expect(updatedListener).toHaveBeenCalledTimes(2);
      expect(readCookieConsent().status).toBe("declined");

      // Nodos DOM removidos (diferidos a macrotarea tras evento de consentimiento)
      await waitFor(() => {
        expect(
          document.querySelector('script[src*="googletagmanager.com/gtag/js"]')
        ).toBeNull();
        expect(document.querySelector("script#ga-init")).toBeNull();
        expect(document.querySelector("script#meta-pixel-init")).toBeNull();
        expect(
          document.querySelector('script[src*="connect.facebook.net"]')
        ).toBeNull();
        expect(
          document.querySelector("script#merchantWidgetScript")
        ).toBeNull();
        expect(
          document.querySelector("script#google-customer-reviews-opt-in")
        ).toBeNull();
        expect(
          document.querySelector('iframe[src*="merchantwidget"]')
        ).toBeNull();
        expect(
          document.querySelector('iframe[src*="merchantverse"]')
        ).toBeNull();
      });

      // Flags y APIs revocadas/limpiadas
      expect(win.merchantwidget).toBeUndefined();
      expect(win["ga-disable-G-TEST12345"]).toBe(true);
      expect(gtagMock).toHaveBeenCalledWith("consent", "update", {
        analytics_storage: "denied",
      });
      expect(gtagMock).toHaveBeenCalledWith("consent", "update", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      expect(fbqMock).toHaveBeenCalledWith("consent", "revoke");
      expect(win.fbq).toBeUndefined();
      expect(win._fbq).toBeUndefined();
      expect(win.renderOptIn).toBeUndefined();

      // Cookies expiradas
      expect(document.cookie).not.toContain("_ga=");
      expect(document.cookie).not.toContain("_fbp=");

      // Si luego se vuelve a activar analítica, limpia ga-disable-*
      saveCookieConsent({ analytics: true, marketing: false });
      expect(win["ga-disable-G-TEST12345"]).toBe(false);

      // cleanupNonEssentialTracking directo con gaId explícito
      cleanupNonEssentialTracking({
        analytics: false,
        marketing: false,
        gaId: "G-EXPLICIT99",
      });
      expect(win["ga-disable-G-EXPLICIT99"]).toBe(true);

      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, updatedListener);
    });
  });

  describe("AnalyticsScripts", () => {
    it("mounts 0 external scripts when consent is unset or declined", () => {
      const { rerender } = render(
        React.createElement(AnalyticsScripts, {
          gaId: "G-TEST12345",
          pixelId: "1234567890",
        })
      );

      expect(
        document.querySelector('script[src*="googletagmanager.com"]')
      ).toBeNull();
      expect(screen.queryByTestId("ga-init")).toBeNull();
      expect(screen.queryByTestId("meta-pixel-init")).toBeNull();
      expect(screen.queryByTestId("merchantWidgetScript")).toBeNull();

      act(() => {
        saveCookieConsent({ analytics: false, marketing: false });
      });
      rerender(
        React.createElement(AnalyticsScripts, {
          gaId: "G-TEST12345",
          pixelId: "1234567890",
        })
      );

      expect(
        document.querySelector('script[src*="googletagmanager.com"]')
      ).toBeNull();
      expect(screen.queryByTestId("ga-init")).toBeNull();
      expect(screen.queryByTestId("meta-pixel-init")).toBeNull();
      expect(screen.queryByTestId("merchantWidgetScript")).toBeNull();
    });

    it("mounts GA4 + Merchant Widget (and NOT Meta Pixel) when analytics=true, marketing=false", () => {
      saveCookieConsent({ analytics: true, marketing: false });

      render(
        React.createElement(AnalyticsScripts, {
          gaId: "G-TEST12345",
          pixelId: "1234567890",
        })
      );

      expect(
        screen.getByTestId(
          "https://www.googletagmanager.com/gtag/js?id=G-TEST12345"
        )
      ).toBeInTheDocument();
      expect(screen.getByTestId("ga-init")).toBeInTheDocument();
      expect(screen.getByTestId("ga-init").textContent).toContain(
        "ad_storage: 'denied'"
      );
      expect(screen.getByTestId("ga-init").textContent).toContain(
        "allow_google_signals: false"
      );
      expect(screen.getByTestId("merchantWidgetScript")).toBeInTheDocument();
      expect(screen.queryByTestId("meta-pixel-init")).toBeNull();
    });

    it("mounts Meta Pixel (and NOT GA4 or Merchant Widget) when analytics=false, marketing=true", () => {
      saveCookieConsent({ analytics: false, marketing: true });

      render(
        React.createElement(AnalyticsScripts, {
          gaId: "G-TEST12345",
          pixelId: "1234567890",
        })
      );

      expect(screen.getByTestId("meta-pixel-init")).toBeInTheDocument();
      expect(
        document.querySelector('script[src*="googletagmanager.com"]')
      ).toBeNull();
      expect(screen.queryByTestId("ga-init")).toBeNull();
      expect(screen.queryByTestId("merchantWidgetScript")).toBeNull();
    });

    it("unmounts all scripts immediately and executes cleanup when revokeCookieConsent() is called after full consent", () => {
      saveCookieConsent({ analytics: true, marketing: true });

      render(
        React.createElement(AnalyticsScripts, {
          gaId: "G-TEST12345",
          pixelId: "1234567890",
        })
      );

      expect(
        screen.getByTestId(
          "https://www.googletagmanager.com/gtag/js?id=G-TEST12345"
        )
      ).toBeInTheDocument();
      expect(screen.getByTestId("ga-init")).toBeInTheDocument();
      expect(screen.getByTestId("ga-init").textContent).toContain(
        "ad_storage: 'granted'"
      );
      expect(screen.getByTestId("ga-init").textContent).toContain(
        "allow_google_signals: true"
      );
      expect(screen.getByTestId("merchantWidgetScript")).toBeInTheDocument();
      expect(screen.getByTestId("meta-pixel-init")).toBeInTheDocument();

      const win = window as unknown as MutableWindow;
      const gtagMock = vi.fn();
      const fbqMock = vi.fn();
      win.gtag = gtagMock;
      win.fbq = fbqMock;
      win._fbq = fbqMock;
      document.cookie = "_ga=GA1.2.111.222; path=/";
      document.cookie = "_fbp=fb.1.111.222; path=/";

      act(() => {
        revokeCookieConsent();
      });

      expect(
        document.querySelector('script[src*="googletagmanager.com"]')
      ).toBeNull();
      expect(screen.queryByTestId("ga-init")).toBeNull();
      expect(screen.queryByTestId("merchantWidgetScript")).toBeNull();
      expect(screen.queryByTestId("meta-pixel-init")).toBeNull();

      expect(win["ga-disable-G-TEST12345"]).toBe(true);
      expect(fbqMock).toHaveBeenCalledWith("consent", "revoke");
      expect(gtagMock).toHaveBeenCalledWith("consent", "update", {
        analytics_storage: "denied",
      });
      expect(win.fbq).toBeUndefined();
      expect(win._fbq).toBeUndefined();
      expect(document.cookie).not.toContain("_ga=");
      expect(document.cookie).not.toContain("_fbp=");
    });

    it("rejects unsafe or malformed gaId and pixelId values without rendering scripts", () => {
      saveCookieConsent({ analytics: true, marketing: true });

      render(
        React.createElement(AnalyticsScripts, {
          gaId: "G-BAD<script>",
          pixelId: "12345abc!",
        })
      );

      expect(
        document.querySelector('script[src*="googletagmanager.com"]')
      ).toBeNull();
      expect(screen.queryByTestId("ga-init")).toBeNull();
      expect(screen.queryByTestId("meta-pixel-init")).toBeNull();
      // Merchant Widget sigue operando por consentimiento de analítica válido
      expect(screen.getByTestId("merchantWidgetScript")).toBeInTheDocument();
    });
  });

  describe("GoogleCustomerReviewsOptIn y ConfirmacionPedidoClient", () => {
    it("blocks GoogleCustomerReviewsOptIn script and window.renderOptIn when consent is unset or analytics=false", () => {
      const { rerender } = render(
        React.createElement(GoogleCustomerReviewsOptIn, {
          orderId: "ORD-1",
          email: "cliente@ejemplo.com",
          estimatedDeliveryDate: "2026-07-10",
        })
      );

      expect(screen.queryByTestId("google-customer-reviews-opt-in")).toBeNull();
      expect(
        document.querySelector('script[src*="apis.google.com/js/platform.js"]')
      ).toBeNull();
      expect(window.renderOptIn).toBeUndefined();

      saveCookieConsent({ analytics: false, marketing: true });
      rerender(
        React.createElement(GoogleCustomerReviewsOptIn, {
          orderId: "ORD-1",
          email: "cliente@ejemplo.com",
          estimatedDeliveryDate: "2026-07-10",
        })
      );

      expect(screen.queryByTestId("google-customer-reviews-opt-in")).toBeNull();
      expect(window.renderOptIn).toBeUndefined();
    });

    it("mounts apis.google.com/js/platform.js and defines window.renderOptIn when analytics=true", () => {
      saveCookieConsent({ analytics: true, marketing: false });

      render(
        React.createElement(GoogleCustomerReviewsOptIn, {
          orderId: "ORD-1",
          email: "cliente@ejemplo.com",
          estimatedDeliveryDate: "2026-07-10",
        })
      );

      const script = screen.getByTestId("google-customer-reviews-opt-in");
      expect(script).toBeInTheDocument();
      expect(script).toHaveAttribute(
        "src",
        "https://apis.google.com/js/platform.js?onload=renderOptIn"
      );
      expect(typeof window.renderOptIn).toBe("function");
    });

    it("ConfirmacionPedidoClient shows disabled survey notice and 'Configurar cookies' without mounting GoogleCustomerReviewsOptIn when analytics=false", async () => {
      const openPrefsSpy = vi.fn();
      window.addEventListener(OPEN_COOKIE_PREFERENCES_EVENT, openPrefsSpy);

      saveCookieConsent({ analytics: false, marketing: false });

      render(React.createElement(ConfirmacionPedidoClient));

      await waitFor(() => {
        expect(screen.getByText("ORD-1")).toBeInTheDocument();
      });

      expect(screen.getByText("cliente@ejemplo.com")).toBeInTheDocument();
      expect(
        screen.getByText(
          /encuesta opcional de satisfacción con Google está deshabilitada/i
        )
      ).toBeInTheDocument();

      const configBtn = screen.getByRole("button", {
        name: /Configurar cookies/i,
      });
      expect(configBtn).toBeInTheDocument();

      expect(screen.queryByTestId("google-customer-reviews-opt-in")).toBeNull();
      expect(window.renderOptIn).toBeUndefined();

      fireEvent.click(configBtn);
      expect(openPrefsSpy).toHaveBeenCalledTimes(1);

      window.removeEventListener(OPEN_COOKIE_PREFERENCES_EVENT, openPrefsSpy);
    });

    it("ConfirmacionPedidoClient mounts GoogleCustomerReviewsOptIn when analytics=true", async () => {
      saveCookieConsent({ analytics: true, marketing: false });

      render(React.createElement(ConfirmacionPedidoClient));

      await waitFor(() => {
        expect(screen.getByText("ORD-1")).toBeInTheDocument();
        expect(
          screen.getByTestId("google-customer-reviews-opt-in")
        ).toBeInTheDocument();
        expect(typeof window.renderOptIn).toBe("function");
      });

      expect(
        screen.queryByRole("button", { name: /Configurar cookies/i })
      ).toBeNull();
    });
  });

  describe("CookieBanner y CookiePreferencesPanel", () => {
    it("CookieBanner waits 4000ms when status=unset and handles Solo esenciales", () => {
      vi.useFakeTimers();

      render(React.createElement(CookieBanner));

      expect(screen.queryByRole("dialog")).toBeNull();

      act(() => {
        vi.advanceTimersByTime(3999);
      });
      expect(screen.queryByRole("dialog")).toBeNull();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Solo esenciales" }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(readCookieConsent()).toMatchObject({
        status: "declined",
        analytics: false,
        marketing: false,
      });
    });

    it("CookieBanner supports Configurar -> toggle switches -> Guardar preferencias and Aceptar todo", () => {
      vi.useFakeTimers();

      const { unmount } = render(React.createElement(CookieBanner));
      act(() => {
        vi.advanceTimersByTime(4000);
      });

      fireEvent.click(screen.getByRole("button", { name: "Configurar" }));
      const switches = screen.getAllByRole("switch");
      expect(switches).toHaveLength(2);

      // Activar analítica, mantener marketing desactivado
      fireEvent.click(switches[0]);
      fireEvent.click(
        screen.getByRole("button", { name: "Guardar preferencias" })
      );

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(readCookieConsent()).toMatchObject({
        status: "custom",
        analytics: true,
        marketing: false,
      });

      unmount();
      window.localStorage.clear();

      render(React.createElement(CookieBanner));
      act(() => {
        vi.advanceTimersByTime(4000);
      });

      fireEvent.click(screen.getByRole("button", { name: "Aceptar todo" }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(readCookieConsent()).toMatchObject({
        status: "accepted",
        analytics: true,
        marketing: true,
      });
    });

    it("CookieBanner reopens immediately upon OPEN_COOKIE_PREFERENCES_EVENT even after prior decision", () => {
      vi.useFakeTimers();
      saveCookieConsent({ analytics: false, marketing: false });

      render(React.createElement(CookieBanner));
      expect(screen.queryByRole("dialog")).toBeNull();

      act(() => {
        window.dispatchEvent(new Event(OPEN_COOKIE_PREFERENCES_EVENT));
      });

      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Guardar preferencias" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Cerrar" })
      ).toBeInTheDocument();
    });

    it("CookiePreferencesPanel reflects state in real time and supports Aceptar todo, partial custom save, and Revocar y usar solo esenciales", () => {
      render(React.createElement(CookiePreferencesPanel));

      expect(screen.getByText("Pendiente de decisión")).toBeInTheDocument();

      // Sincronización externa en tiempo real
      act(() => {
        saveCookieConsent({ analytics: true, marketing: false });
      });
      expect(
        screen.getByText("Configuración personalizada")
      ).toBeInTheDocument();

      // Aceptar todo
      fireEvent.click(screen.getByRole("button", { name: "Aceptar todo" }));
      expect(screen.getByText("Todas aceptadas")).toBeInTheDocument();
      expect(readCookieConsent()).toMatchObject({
        status: "accepted",
        analytics: true,
        marketing: true,
      });

      // Guardar preferencias parciales (desactivar marketing)
      const switches = screen.getAllByRole("switch");
      fireEvent.click(switches[1]);
      fireEvent.click(
        screen.getByRole("button", { name: "Guardar preferencias" })
      );
      expect(
        screen.getByText("Configuración personalizada")
      ).toBeInTheDocument();
      expect(readCookieConsent()).toMatchObject({
        status: "custom",
        analytics: true,
        marketing: false,
      });

      // Revocar y usar solo esenciales
      fireEvent.click(
        screen.getByRole("button", { name: "Revocar y usar solo esenciales" })
      );
      expect(
        screen.getByText("Solo esenciales (no esenciales bloqueadas)")
      ).toBeInTheDocument();
      expect(readCookieConsent()).toMatchObject({
        status: "declined",
        analytics: false,
        marketing: false,
      });
    });
  });

  describe("Coherencia legal y estática (/legal/privacidad y /legal/cookies)", () => {
    const FORBIDDEN_CLAUSES = [
      "aceptación tácita, libre e irrevocable",
      "No realiza seguimiento del comportamiento",
      "todas las tecnologías utilizadas son de naturaleza estrictamente funcional",
      "El aviso informativo no tiene como finalidad solicitar consentimiento",
    ];

    const REQUIRED_PROVIDERS = [
      "Google Analytics 4",
      "Meta Pixel",
      "Google Merchant",
      "Google Customer Reviews",
    ];

    it("preserves force-static, index/follow robots, July 2026 dates, single <h1>, 4 providers, CookiePreferencesPanel, and zero contradictory clauses on /legal/privacidad", () => {
      expect(PrivacidadModule.dynamic).toBe("force-static");
      expect(PrivacidadModule.metadata.robots).toMatchObject({
        index: true,
        follow: true,
      });

      const PrivacidadPage = PrivacidadModule.default;
      const { container } = render(React.createElement(PrivacidadPage));

      const headings = screen.getAllByRole("heading", { level: 1 });
      expect(headings).toHaveLength(1);

      const text = container.textContent ?? "";
      expect(text).toContain("01 Jul, 2026");
      expect(text).toContain("Julio 2026");
      expect(container.innerHTML).toContain("2026-07-01");

      for (const provider of REQUIRED_PROVIDERS) {
        expect(text).toContain(provider);
      }

      expect(
        screen.getByRole("region", {
          name: "Panel de gestión de preferencias de cookies",
        })
      ).toBeInTheDocument();

      const sourceText = fs.readFileSync(
        path.resolve(
          process.cwd(),
          "src/app/(public)/legal/privacidad/page.tsx"
        ),
        "utf8"
      );

      for (const clause of FORBIDDEN_CLAUSES) {
        expect(text).not.toContain(clause);
        expect(sourceText).not.toContain(clause);
      }
    });

    it("preserves force-static, index/follow robots, July 2026 dates, single <h1>, 4 providers, CookiePreferencesPanel, and zero contradictory clauses on /legal/cookies", () => {
      expect(CookiesModule.dynamic).toBe("force-static");
      expect(CookiesModule.metadata.robots).toMatchObject({
        index: true,
        follow: true,
      });

      const CookiesPage = CookiesModule.default;
      const { container } = render(React.createElement(CookiesPage));

      const headings = screen.getAllByRole("heading", { level: 1 });
      expect(headings).toHaveLength(1);

      const text = container.textContent ?? "";
      expect(text).toContain("01 Jul, 2026");
      expect(text).toContain("Julio 2026");
      expect(container.innerHTML).toContain("2026-07-01");

      for (const provider of REQUIRED_PROVIDERS) {
        expect(text).toContain(provider);
      }

      expect(
        screen.getByRole("region", {
          name: "Panel de gestión de preferencias de cookies",
        })
      ).toBeInTheDocument();

      const sourceText = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/(public)/legal/cookies/page.tsx"),
        "utf8"
      );

      for (const clause of FORBIDDEN_CLAUSES) {
        expect(text).not.toContain(clause);
        expect(sourceText).not.toContain(clause);
      }
    });
  });
});
