/**
 * ============================================================================
 * FILE: src/context/CartContext.tsx
 * PURPOSE: Provides global shopping cart state, slide-over drawer visibility,
 *          and multi-currency subtotal calculations synced with PostgreSQL
 *          (`user_cart_items`) when signed in, falling back to localStorage offline.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing cart persistence keys or cart item deduplication behavior
 * - Adding cart-level state (e.g., coupon persistence or quantity support)
 *
 * DO NOT MODIFY HERE FOR:
 * - Cart drawer UI layout or item card rendering — edit src/components/storefront/CartDrawer.tsx
 * - Currency formatting or license tier pricing math — edit src/lib/formatPrice.ts
 * ============================================================================
 */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
import { resolveCartItemPrice } from "@/lib/formatPrice";
import { useLocalStorageState } from "@/lib/useLocalStorageState";
import {
  clearSyncedCartItems,
  fetchSyncedCart,
  removeSyncedCartItem,
  upsertSyncedCartItem,
} from "@/services/accountSyncService";
import type { CartItem, CurrencyCode } from "@/types/store";

const EMPTY_CART: CartItem[] = [];

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  getSubtotal: (currency: CurrencyCode) => number;
  hasItem: (itemId: string) => boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  // [CONFIG]: localStorage persistence key for offline preview shopping cart fallback
  const [localItems, setLocalItems] = useLocalStorageState<CartItem[]>(
    "kv_cart",
    EMPTY_CART
  );
  const [backendCartSnapshot, setBackendCartSnapshot] = useState<{
    userId: string;
    items: CartItem[];
  } | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isBackendSynced = Boolean(
    user && backendCartSnapshot?.userId === user.id
  );
  const items = isBackendSynced
    ? (backendCartSnapshot?.items ?? EMPTY_CART)
    : localItems;

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchSyncedCart().then((res) => {
      if (!active || !res.dbConfigured) return;
      setBackendCartSnapshot({ userId: user.id, items: res.items });
    });
    return () => {
      active = false;
    };
  }, [user]);

  const addItem = useCallback(
    (incoming: CartItem) => {
      if (user && isBackendSynced) {
        setBackendCartSnapshot((prev) => {
          const current = prev?.items ?? [];
          return {
            userId: user.id,
            items: [
              incoming,
              ...current.filter((i) => i.itemId !== incoming.itemId),
            ],
          };
        });
        setIsDrawerOpen(true);
        void upsertSyncedCartItem(incoming).then((res) => {
          if (res.dbConfigured && res.items) {
            setBackendCartSnapshot({ userId: user.id, items: res.items });
          }
        });
        return;
      }

      setLocalItems((prev) => [
        ...prev.filter((i) => i.itemId !== incoming.itemId),
        incoming,
      ]);
      setIsDrawerOpen(true);
      if (user) {
        void upsertSyncedCartItem(incoming).then((res) => {
          if (res.dbConfigured && res.items) {
            setBackendCartSnapshot({ userId: user.id, items: res.items });
          }
        });
      }
    },
    [user, isBackendSynced, setLocalItems]
  );

  const removeItem = useCallback(
    (itemId: string) => {
      if (user && isBackendSynced) {
        setBackendCartSnapshot((prev) =>
          prev
            ? {
                ...prev,
                items: prev.items.filter((i) => i.itemId !== itemId),
              }
            : prev
        );
        void removeSyncedCartItem(itemId).then((res) => {
          if (res.dbConfigured && res.items) {
            setBackendCartSnapshot({ userId: user.id, items: res.items });
          }
        });
        return;
      }

      setLocalItems((prev) => prev.filter((i) => i.itemId !== itemId));
    },
    [user, isBackendSynced, setLocalItems]
  );

  const clearCart = useCallback(() => {
    if (user && isBackendSynced) {
      setBackendCartSnapshot({ userId: user.id, items: EMPTY_CART });
      void clearSyncedCartItems();
      return;
    }

    setLocalItems(EMPTY_CART);
    if (user) {
      void clearSyncedCartItems();
    }
  }, [user, isBackendSynced, setLocalItems]);

  const getSubtotal = useCallback(
    (currency: CurrencyCode) =>
      items.reduce(
        (sum, item) => sum + resolveCartItemPrice(item, currency),
        0
      ),
    [items]
  );

  const hasItem = useCallback(
    (itemId: string) => items.some((i) => i.itemId === itemId),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      addItem,
      removeItem,
      clearCart,
      getSubtotal,
      hasItem,
    }),
    [items, isDrawerOpen, addItem, removeItem, clearCart, getSubtotal, hasItem]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
