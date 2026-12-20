/**
 * ============================================================================
 * FILE: src/services/accountSyncService.ts
 * PURPOSE: Same-origin client helpers for syncing authenticated buyer
 *          Wishlist (`user_wishlists`) and Cart (`user_cart_items`) with DB.
 *          Gracefully returns `dbConfigured: false` when DB/backend is offline.
 * ============================================================================
 */
"use client";

import type { CartItem } from "@/types/store";

export async function fetchSyncedWishlist(): Promise<{
  dbConfigured: boolean;
  wishlistIds: string[];
}> {
  try {
    const res = await fetch("/api/account/wishlist", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return { dbConfigured: false, wishlistIds: [] };
    const data = (await res.json().catch(() => ({}))) as {
      dbConfigured?: boolean;
      wishlistIds?: string[];
    };
    return {
      dbConfigured: Boolean(data.dbConfigured),
      wishlistIds: data.wishlistIds ?? [],
    };
  } catch {
    return { dbConfigured: false, wishlistIds: [] };
  }
}

export async function toggleSyncedWishlistItem(itemId: string): Promise<{
  dbConfigured: boolean;
  wishlistIds?: string[];
}> {
  try {
    const res = await fetch("/api/account/wishlist/toggle", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    if (!res.ok) return { dbConfigured: false };
    const data = (await res.json().catch(() => ({}))) as {
      dbConfigured?: boolean;
      wishlistIds?: string[];
    };
    return {
      dbConfigured: Boolean(data.dbConfigured),
      wishlistIds: data.wishlistIds,
    };
  } catch {
    return { dbConfigured: false };
  }
}

export async function mergeSyncedWishlistItems(itemIds: string[]): Promise<{
  dbConfigured: boolean;
  wishlistIds?: string[];
}> {
  try {
    const res = await fetch("/api/account/wishlist", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemIds }),
    });
    if (!res.ok) return { dbConfigured: false };
    const data = (await res.json().catch(() => ({}))) as {
      dbConfigured?: boolean;
      wishlistIds?: string[];
    };
    return {
      dbConfigured: Boolean(data.dbConfigured),
      wishlistIds: data.wishlistIds,
    };
  } catch {
    return { dbConfigured: false };
  }
}

export async function fetchSyncedCart(): Promise<{
  dbConfigured: boolean;
  items: CartItem[];
}> {
  try {
    const res = await fetch("/api/account/cart", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return { dbConfigured: false, items: [] };
    const data = (await res.json().catch(() => ({}))) as {
      dbConfigured?: boolean;
      items?: CartItem[];
    };
    return {
      dbConfigured: Boolean(data.dbConfigured),
      items: data.items ?? [],
    };
  } catch {
    return { dbConfigured: false, items: [] };
  }
}

export async function upsertSyncedCartItem(item: CartItem): Promise<{
  dbConfigured: boolean;
  items?: CartItem[];
}> {
  try {
    const res = await fetch("/api/account/cart/items", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    if (!res.ok) return { dbConfigured: false };
    const data = (await res.json().catch(() => ({}))) as {
      dbConfigured?: boolean;
      items?: CartItem[];
    };
    return {
      dbConfigured: Boolean(data.dbConfigured),
      items: data.items,
    };
  } catch {
    return { dbConfigured: false };
  }
}

export async function removeSyncedCartItem(itemId: string): Promise<{
  dbConfigured: boolean;
  items?: CartItem[];
}> {
  try {
    const res = await fetch(
      `/api/account/cart/items/${encodeURIComponent(itemId)}`,
      {
        method: "DELETE",
        credentials: "include",
      }
    );
    if (!res.ok) return { dbConfigured: false };
    const data = (await res.json().catch(() => ({}))) as {
      dbConfigured?: boolean;
      items?: CartItem[];
    };
    return {
      dbConfigured: Boolean(data.dbConfigured),
      items: data.items,
    };
  } catch {
    return { dbConfigured: false };
  }
}

export async function clearSyncedCartItems(): Promise<void> {
  try {
    await fetch("/api/account/cart", {
      method: "DELETE",
      credentials: "include",
    });
  } catch {
    // Ignore offline fallback failures
  }
}
