import { createContext } from "react";
import type { Session, User } from "@supabase/supabase-js";
import type { ShippingInfo } from "@/lib/shipping";

// ── Shared Context Types & Instances ───────────────────────────
// Kept in a zero-runtime-dependency module so src/providers/index.tsx
// does not pull Supabase, react-hot-toast, or provider logic into
// the initial critical bundle.

export interface Profile {
  id: string;
  role: "admin" | "user";
  email?: string;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  authModalContext: string | null;
  showAuthModal: (context?: string) => void;
  hideAuthModal: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

type NotifType =
  | "push_permission"
  | "favorites_hint"
  | "cart_hint"
  | "auth_hint"
  | "new_product"
  | "new_offer"
  | "manual"
  | "info";

export interface AppNotification {
  id: string;
  type: NotifType | string;
  title: string;
  message: string;
  image_url: string | null;
  target_url: string | null;
  cta_label: string | null;
  read: boolean;
  created_at: string;
}

export type PushPermissionStatus =
  | "default"
  | "granted"
  | "denied"
  | "unsupported";

export interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllHintsRead: () => void;
  dismissNotification: (id: string) => void;
  addLocalNotification: (
    notif: Pick<AppNotification, "type" | "title" | "message" | "target_url">
  ) => void;
  subscribeToPush: () => Promise<boolean>;
  pushPermissionStatus: PushPermissionStatus;
  pushPromptDismissed: boolean;
}

export const NotificationContext =
  createContext<NotificationContextValue | null>(null);

export interface CartProduct {
  id: string;
  name: string;
  price: number;
  old_price?: number | null;
  image_path?: string | null;
  images?: string[] | null;
  slug?: string | null;
  offer_ends_at?: string | null;
  offer_starts_at?: string | null;
  is_active?: boolean;
  sector?: string | null;
  category?: string | null;
  categories?: { name: string; catalog: string } | null;
  /** Talla seleccionada por el usuario */
  selectedSize?: string | null;
  /** Modo de precio: 'normal' | 'wholesale' | 'labor' */
  priceMode?: "normal" | "wholesale" | "labor";
  price_by_size?: Record<string, number> | null;
  offer_by_size?: Record<string, number> | null;
}

export interface CartItem {
  id: string;
  product: CartProduct;
  quantity: number;
  color: string | null;
  note: string;
}

export interface CartContextValue {
  cartItems: CartItem[];
  addToCart: (
    product: CartProduct,
    quantity?: number,
    color?: string | null,
    note?: string
  ) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  refreshCartPrices: () => Promise<void>;
  isRefreshingPrices: boolean;
  arePricesStale: boolean;
  consecutiveRefreshFailures: number;
  /** Información de envío seleccionada por el usuario */
  shippingInfo: ShippingInfo | null;
  setShippingInfo: (info: ShippingInfo | null) => void;
}

export const CartContext = createContext<CartContextValue | undefined>(
  undefined
);

export interface FavoritesContextValue {
  favorites: string[];
  toggleFavorite: (productId: string) => Promise<void>;
  isFavorite: (productId: string) => boolean;
}

export const FavoritesContext = createContext<
  FavoritesContextValue | undefined
>(undefined);

export interface ConfirmOptions {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  type?: "danger" | "warning" | "info";
}

export type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

export const ConfirmContext = createContext<ConfirmFn | undefined>(undefined);

// ── External Store Bridge (useSyncExternalStore) ───────────────

interface DeferredContextSnapshot {
  auth: AuthContextValue | undefined;
  notifications: NotificationContextValue | null;
  cart: CartContextValue | undefined;
  favorites: FavoritesContextValue | undefined;
  confirm: ConfirmFn | undefined;
}

export const INITIAL_DEFERRED_SNAPSHOT: DeferredContextSnapshot = {
  auth: undefined,
  notifications: null,
  cart: undefined,
  favorites: undefined,
  confirm: undefined,
};

export interface DeferredBridgeStore {
  getSnapshot: () => DeferredContextSnapshot;
  getServerSnapshot: () => DeferredContextSnapshot;
  subscribe: (listener: () => void) => () => void;
  publish: (next: DeferredContextSnapshot) => void;
}

export function createDeferredBridgeStore(): DeferredBridgeStore {
  let snapshot: DeferredContextSnapshot = INITIAL_DEFERRED_SNAPSHOT;
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => INITIAL_DEFERRED_SNAPSHOT,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    publish: (next) => {
      if (
        snapshot.auth === next.auth &&
        snapshot.notifications === next.notifications &&
        snapshot.cart === next.cart &&
        snapshot.favorites === next.favorites &&
        snapshot.confirm === next.confirm
      ) {
        return;
      }
      snapshot = next;
      listeners.forEach((listener) => {
        listener();
      });
    },
  };
}
