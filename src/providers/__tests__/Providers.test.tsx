import React, { useEffect } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

vi.mock("next-themes", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

vi.mock("@/lib/supabaseClient", () => ({
  getSupabaseClient: () => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: null },
        error: null,
      }),
      getSession: vi.fn().mockResolvedValue({
        data: { session: null },
        error: null,
      }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            gte: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      }),
    }),
  }),
}));

import { Providers } from "@/providers";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useNotifications } from "@/context/NotificationContext";
import { useConfirm } from "@/context/ConfirmContext";

function ProbePage({
  onMount,
  onUnmount,
}: {
  onMount: () => void;
  onUnmount: () => void;
}) {
  const { user, authModalContext, showAuthModal } = useAuth();
  const { cartCount, addToCart } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { unreadCount } = useNotifications();
  const confirm = useConfirm();

  useEffect(() => {
    onMount();
    return () => {
      onUnmount();
    };
  }, [onMount, onUnmount]);

  return (
    <main data-testid="page-main">
      <span data-testid="auth-user">{user ? user.id : "guest"}</span>
      <span data-testid="auth-modal">{authModalContext ?? "closed"}</span>
      <span data-testid="cart-count">{cartCount}</span>
      <span data-testid="fav-status">
        {isFavorite("11111111-1111-4111-8111-111111111111") ? "yes" : "no"}
      </span>
      <span data-testid="unread-count">{unreadCount}</span>
      <button
        type="button"
        onClick={() =>
          addToCart({
            id: "11111111-1111-4111-8111-111111111111",
            name: "Scrub Médico Pro",
            price: 35,
          })
        }
      >
        Agregar
      </button>
      <button
        type="button"
        onClick={() =>
          void toggleFavorite("11111111-1111-4111-8111-111111111111")
        }
      >
        Favorito
      </button>
      <button type="button" onClick={() => showAuthModal("cart")}>
        Abrir login
      </button>
      <button
        type="button"
        onClick={() => void confirm({ title: "Confirmar prueba" })}
      >
        Confirmar
      </button>
    </main>
  );
}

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

describe("Providers sibling bridge (no blank flash / no remount)", () => {
  const originalRequestIdleCallback = window.requestIdleCallback;
  const originalCancelIdleCallback = window.cancelIdleCallback;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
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
    Object.defineProperty(window, "matchMedia", {
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    cleanup();
    window.requestIdleCallback = originalRequestIdleCallback;
    window.cancelIdleCallback = originalCancelIdleCallback;
    Object.defineProperty(window, "matchMedia", {
      value: originalMatchMedia,
      writable: true,
      configurable: true,
    });
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps children mounted with exact DOM identity before, during, and after DeferredProviders mounts", async () => {
    let idleCallback: IdleRequestCallback | null = null;
    window.requestIdleCallback = vi.fn((cb: IdleRequestCallback) => {
      idleCallback = cb;
      return 1;
    });
    window.cancelIdleCallback = vi.fn();

    const onMount = vi.fn();
    const onUnmount = vi.fn();

    const { container } = render(
      <Providers>
        <ProbePage onMount={onMount} onUnmount={onUnmount} />
      </Providers>
    );

    // 1. Children render immediately with guest/empty defaults
    const initialMain = screen.getByTestId("page-main");
    expect(initialMain).toBeInTheDocument();
    expect(screen.getByTestId("auth-user")).toHaveTextContent("guest");
    expect(screen.getByTestId("cart-count")).toHaveTextContent("0");
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(onUnmount).toHaveBeenCalledTimes(0);

    // 2. Fire requestIdleCallback so DeferredProviders begins loading
    expect(idleCallback).not.toBeNull();
    await act(async () => {
      idleCallback?.({
        didTimeout: false,
        timeRemaining: () => 50,
      });
    });

    // Main DOM node must stay present even while DeferredProviders mounts/loads
    expect(container.querySelector("main")).toBe(initialMain);
    expect(onUnmount).toHaveBeenCalledTimes(0);

    // 3. Once DeferredProviders resolves, live context interactions work in-place
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
      expect(screen.getByTestId("cart-count")).toHaveTextContent("1");
    });

    fireEvent.click(screen.getByRole("button", { name: "Favorito" }));
    expect(screen.getByTestId("fav-status")).toHaveTextContent("yes");

    fireEvent.click(screen.getByRole("button", { name: "Abrir login" }));
    expect(screen.getByTestId("auth-modal")).toHaveTextContent("cart");

    // 4. Verify the DOM node was NEVER replaced or remounted at any point
    expect(container.querySelector("main")).toBe(initialMain);
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(onUnmount).toHaveBeenCalledTimes(0);
  });

  it("propagates pre-existing localStorage cart and favorites without unmounting children", async () => {
    localStorage.setItem(
      "liss_cart",
      JSON.stringify([
        {
          id: "line-1",
          product: {
            id: "11111111-1111-4111-8111-111111111111",
            name: "Scrub",
            price: 35,
          },
          quantity: 2,
          color: null,
          note: "",
        },
      ])
    );

    let idleCallback: IdleRequestCallback | null = null;
    window.requestIdleCallback = vi.fn((cb: IdleRequestCallback) => {
      idleCallback = cb;
      return 2;
    });
    window.cancelIdleCallback = vi.fn();

    const onMount = vi.fn();
    const onUnmount = vi.fn();

    const { container } = render(
      <Providers>
        <ProbePage onMount={onMount} onUnmount={onUnmount} />
      </Providers>
    );

    const initialMain = screen.getByTestId("page-main");
    expect(screen.getByTestId("cart-count")).toHaveTextContent("0");

    await act(async () => {
      idleCallback?.({
        didTimeout: false,
        timeRemaining: () => 50,
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId("cart-count")).toHaveTextContent("2");
    });

    expect(container.querySelector("main")).toBe(initialMain);
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(onUnmount).toHaveBeenCalledTimes(0);
  });
});
