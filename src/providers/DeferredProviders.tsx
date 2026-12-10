"use client";
// ──────────────────────────────────────────────────────────────
// DEFERRED PROVIDERS
// ──────────────────────────────────────────────────────────────
// Este componente agrupa todos los providers que dependen de
// Supabase, react-hot-toast u otras dependencias pesadas.
//
// Se carga LAZY con next/dynamic({ ssr: false }) desde Providers/index.tsx
// como un hermano invisible de <DeferredContextShell>, lo que excluye
// Supabase y react-hot-toast del bundle inicial de JS sin desmontar ni
// volver a montar el árbol DOM de {children}.
//
// Cuando estos providers se montan, DeferredBridgePublisher publica
// los valores vivos de cada contexto hacia el DeferredBridgeStore para
// actualizar in-place el shell que envuelve a {children}.
// ──────────────────────────────────────────────────────────────
import { useContext, useEffect } from "react";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { ConfirmProvider } from "@/context/ConfirmContext";
import { NotificationProvider } from "@/context/NotificationContext";
import {
  AuthContext,
  CartContext,
  ConfirmContext,
  FavoritesContext,
  INITIAL_DEFERRED_SNAPSHOT,
  NotificationContext,
  type DeferredBridgeStore,
} from "./deferredContextBridge";

function DeferredBridgePublisher({ store }: { store: DeferredBridgeStore }) {
  const auth = useContext(AuthContext);
  const notifications = useContext(NotificationContext);
  const cart = useContext(CartContext);
  const favorites = useContext(FavoritesContext);
  const confirm = useContext(ConfirmContext);

  useEffect(() => {
    store.publish({
      auth,
      notifications,
      cart,
      favorites,
      confirm,
    });
  }, [store, auth, notifications, cart, favorites, confirm]);

  useEffect(() => {
    return () => {
      store.publish(INITIAL_DEFERRED_SNAPSHOT);
    };
  }, [store]);

  return null;
}

interface DeferredProvidersProps {
  store: DeferredBridgeStore;
}

export function DeferredProviders({ store }: DeferredProvidersProps) {
  return (
    <AuthProvider>
      <NotificationProvider>
        <CartProvider>
          <FavoritesProvider>
            <ConfirmProvider>
              <DeferredBridgePublisher store={store} />
              <Toaster
                position="bottom-center"
                toastOptions={{
                  duration: 3000,
                  style: {
                    borderRadius: "12px",
                    background: "#1e293b",
                    color: "#f8fafc",
                    fontSize: "14px",
                    fontFamily: "var(--font-sans, Manrope, sans-serif)",
                  },
                  success: {
                    iconTheme: {
                      primary: "#143067",
                      secondary: "#ffffff",
                    },
                  },
                }}
              />
            </ConfirmProvider>
          </FavoritesProvider>
        </CartProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
