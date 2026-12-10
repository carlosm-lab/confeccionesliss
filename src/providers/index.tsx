"use client";
// ──────────────────────────────────────────────────────────────
// PROVIDERS — Capa de contextos globales
// ──────────────────────────────────────────────────────────────
// Arquitectura de dos capas sin re-montaje del DOM:
//
// CAPA 1 — Bundle inicial (ligero, no bloquea FCP/LCP):
//   - QueryClientProvider (React Query)
//   - ThemeProvider (next-themes, necesario para evitar FOUC de tema)
//   - DeferredContextShell (envuelve permanentemente a {children} con
//     los 5 Context.Provider alimentados por useSyncExternalStore)
//
// CAPA 2 — DeferredProviders (lazy con next/dynamic, ssr: false):
//   - AuthProvider  → saca Supabase del critical path
//   - CartProvider  → saca Supabase + react-hot-toast del critical path
//   - FavoritesProvider, ConfirmProvider, NotificationProvider
//   - Toaster (react-hot-toast)
//
// ESTRATEGIA DE CARGA SIN PARPADEO:
//   DeferredProviders se monta como HERMANO invisible (no como wrapper
//   de {children}) en requestIdleCallback / setTimeout(200ms).
//   Así, mientras se descarga el chunk diferido (loading: () => null),
//   {children} permanece montado sin desaparecer ni re-montarse nunca.
//   Cuando los providers diferidos están listos, publican sus valores al
//   DeferredBridgeStore y DeferredContextShell los inyecta in-place.
// ──────────────────────────────────────────────────────────────
import * as React from "react";
import dynamic from "next/dynamic";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./theme-provider";
import {
  AuthContext,
  CartContext,
  ConfirmContext,
  FavoritesContext,
  NotificationContext,
  createDeferredBridgeStore,
  type DeferredBridgeStore,
} from "./deferredContextBridge";

// Carga LAZY — excluye Supabase, react-hot-toast y todos los
// contextos pesados del bundle crítico del homepage.
const DeferredProviders = dynamic(
  () => import("./DeferredProviders").then((mod) => mod.DeferredProviders),
  { ssr: false, loading: () => null }
);

const DeferredContextShell = React.memo(function DeferredContextShell({
  store,
  children,
}: {
  store: DeferredBridgeStore;
  children: React.ReactNode;
}) {
  const snapshot = React.useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );

  return (
    <AuthContext.Provider value={snapshot.auth}>
      <NotificationContext.Provider value={snapshot.notifications}>
        <CartContext.Provider value={snapshot.cart}>
          <FavoritesContext.Provider value={snapshot.favorites}>
            <ConfirmContext.Provider value={snapshot.confirm}>
              {children}
            </ConfirmContext.Provider>
          </FavoritesContext.Provider>
        </CartContext.Provider>
      </NotificationContext.Provider>
    </AuthContext.Provider>
  );
});

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const [bridgeStore] = React.useState(createDeferredBridgeStore);

  // Retrasa el montaje de DeferredProviders hasta tiempo de idle del browser.
  // requestIdleCallback asegura que el chunk no se ejecuta durante la ventana
  // del LCP. Fallback de 200ms para browsers sin soporte (Safari <17).
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if ("requestIdleCallback" in window) {
      const win = window as Window & typeof globalThis;
      const idleId = win.requestIdleCallback(() => setMounted(true), {
        timeout: 1500,
      });
      return () => {
        if (typeof win.cancelIdleCallback === "function") {
          win.cancelIdleCallback(idleId);
        }
      };
    }
    const id = setTimeout(() => setMounted(true), 200);
    return () => clearTimeout(id);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
        disableTransitionOnChange
      >
        <DeferredContextShell store={bridgeStore}>
          {children}
        </DeferredContextShell>
        {mounted ? <DeferredProviders store={bridgeStore} /> : null}
      </ThemeProvider>
    </QueryClientProvider>
  );
}
