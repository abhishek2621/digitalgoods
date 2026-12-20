/**
 * ============================================================================
 * FILE: src/context/LibraryContext.tsx
 * PURPOSE: Tracks wishlist IDs, recently viewed product slugs, and unlocked
 *          digital purchases/license keys with download counters in localStorage.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating localStorage keys, default seed views, or recent-views cap
 * - Integrating backend sync for user library, wishlist, or download counts
 *
 * DO NOT MODIFY HERE FOR:
 * - Library page UI, segmented tabs, or token display — edit src/app/library/page.tsx
 * - Wishlist drawer or wishlist page layout — edit src/components/storefront/WishlistDrawer.tsx or src/app/wishlist/page.tsx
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
import { useLocalStorageState } from "@/lib/useLocalStorageState";
import {
  fetchSyncedWishlist,
  mergeSyncedWishlistItems,
  toggleSyncedWishlistItem,
} from "@/services/accountSyncService";
import { fetchOwnedBackendLicensesWithStatus } from "@/services/checkoutService";
import type { PurchasedLicenseItem } from "@/types/store";

const EMPTY_IDS: string[] = [];
const EMPTY_PURCHASES: PurchasedLicenseItem[] = [];
// [CONFIG]: Default product slugs seeded for first-time visitors' recently viewed strip
const INITIAL_RECENT_SLUGS = [
  "aether-cyber-vrm-avatar-studio",
  "obsidian-3d-glass-icon-pack",
];

interface LibraryContextValue {
  wishlistIds: string[];
  recentSlugs: string[];
  purchases: PurchasedLicenseItem[];
  isBackendSynced: boolean;
  isSyncingLicenses: boolean;
  isWishlistDrawerOpen: boolean;
  openWishlistDrawer: () => void;
  closeWishlistDrawer: () => void;
  toggleWishlist: (itemId: string) => void;
  addToWishlist: (itemId: string) => void;
  removeFromWishlist: (itemId: string) => void;
  isWishlisted: (itemId: string) => boolean;
  recordProductView: (slug: string) => void;
  addPurchases: (items: PurchasedLicenseItem[]) => void;
  syncBackendLicenses: (items?: PurchasedLicenseItem[]) => Promise<void>;
  incrementDownloadCount: (licenseKey: string, exactCount?: number) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  // [CONFIG]: localStorage persistence key for offline preview wishlist fallback
  const [localWishlistIds, setLocalWishlistIds] = useLocalStorageState<string[]>(
    "kv_wishlist",
    EMPTY_IDS
  );
  // [CONFIG]: localStorage persistence key for recently viewed product slugs
  const [recentSlugs, setRecentSlugs] = useLocalStorageState<string[]>(
    "kv_recent_views",
    INITIAL_RECENT_SLUGS
  );
  // [CONFIG]: localStorage persistence key for preview-mode unlocked purchases when DB is offline
  const [localPurchases, setLocalPurchases] = useLocalStorageState<
    PurchasedLicenseItem[]
  >("kv_library", EMPTY_PURCHASES);
  const [backendSnapshot, setBackendSnapshot] = useState<{
    userId: string;
    items: PurchasedLicenseItem[];
  } | null>(null);
  const [backendWishlistSnapshot, setBackendWishlistSnapshot] = useState<{
    userId: string;
    ids: string[];
  } | null>(null);
  const [isSyncingLicenses, setIsSyncingLicenses] = useState(false);
  const [isWishlistDrawerOpen, setIsWishlistDrawerOpen] = useState(false);

  const isBackendSynced = Boolean(user && backendSnapshot?.userId === user.id);
  const purchases = isBackendSynced
    ? (backendSnapshot?.items ?? EMPTY_PURCHASES)
    : localPurchases;

  const isWishlistBackendSynced = Boolean(
    user && backendWishlistSnapshot?.userId === user.id
  );
  const wishlistIds = isWishlistBackendSynced
    ? (backendWishlistSnapshot?.ids ?? EMPTY_IDS)
    : localWishlistIds;

  const syncBackendLicenses = useCallback(
    async (providedItems?: PurchasedLicenseItem[]) => {
      if (!user) return;
      if (providedItems) {
        setBackendSnapshot({ userId: user.id, items: providedItems });
        return;
      }
      setIsSyncingLicenses(true);
      try {
        const res = await fetchOwnedBackendLicensesWithStatus();
        if (res.dbConfigured) {
          setBackendSnapshot({ userId: user.id, items: res.licenses });
        }
      } finally {
        setIsSyncingLicenses(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchOwnedBackendLicensesWithStatus().then((res) => {
      if (!active || !res.dbConfigured) return;
      setBackendSnapshot({ userId: user.id, items: res.licenses });
    });
    fetchSyncedWishlist().then((res) => {
      if (!active || !res.dbConfigured) return;
      setBackendWishlistSnapshot({ userId: user.id, ids: res.wishlistIds });
    });
    return () => {
      active = false;
    };
  }, [user]);

  const openWishlistDrawer = useCallback(() => setIsWishlistDrawerOpen(true), []);
  const closeWishlistDrawer = useCallback(
    () => setIsWishlistDrawerOpen(false),
    []
  );

  const toggleWishlist = useCallback(
    (itemId: string) => {
      if (user && isWishlistBackendSynced) {
        setBackendWishlistSnapshot((prev) => {
          const current = prev?.ids ?? [];
          const next = current.includes(itemId)
            ? current.filter((id) => id !== itemId)
            : [itemId, ...current];
          return { userId: user.id, ids: next };
        });
        void toggleSyncedWishlistItem(itemId).then((res) => {
          if (res.dbConfigured && res.wishlistIds) {
            setBackendWishlistSnapshot({
              userId: user.id,
              ids: res.wishlistIds,
            });
          }
        });
        return;
      }

      setLocalWishlistIds((prev) =>
        prev.includes(itemId)
          ? prev.filter((id) => id !== itemId)
          : [...prev, itemId]
      );
      if (user) {
        void toggleSyncedWishlistItem(itemId).then((res) => {
          if (res.dbConfigured && res.wishlistIds) {
            setBackendWishlistSnapshot({
              userId: user.id,
              ids: res.wishlistIds,
            });
          }
        });
      }
    },
    [user, isWishlistBackendSynced, setLocalWishlistIds]
  );

  const addToWishlist = useCallback(
    (itemId: string) => {
      if (user && isWishlistBackendSynced) {
        setBackendWishlistSnapshot((prev) => {
          const current = prev?.ids ?? [];
          if (current.includes(itemId)) return prev;
          return { userId: user.id, ids: [itemId, ...current] };
        });
        void mergeSyncedWishlistItems([itemId]).then((res) => {
          if (res.dbConfigured && res.wishlistIds) {
            setBackendWishlistSnapshot({
              userId: user.id,
              ids: res.wishlistIds,
            });
          }
        });
        return;
      }

      setLocalWishlistIds((prev) =>
        prev.includes(itemId) ? prev : [...prev, itemId]
      );
    },
    [user, isWishlistBackendSynced, setLocalWishlistIds]
  );

  const removeFromWishlist = useCallback(
    (itemId: string) => {
      if (user && isWishlistBackendSynced) {
        setBackendWishlistSnapshot((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            ids: prev.ids.filter((id) => id !== itemId),
          };
        });
        void toggleSyncedWishlistItem(itemId).then((res) => {
          if (res.dbConfigured && res.wishlistIds) {
            setBackendWishlistSnapshot({
              userId: user.id,
              ids: res.wishlistIds,
            });
          }
        });
        return;
      }

      setLocalWishlistIds((prev) => prev.filter((id) => id !== itemId));
    },
    [user, isWishlistBackendSynced, setLocalWishlistIds]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const recordProductView = useCallback(
    (slug: string) => {
      setRecentSlugs((prev) =>
        [slug, ...prev.filter((s) => s !== slug)].slice(0, 4)
      );
    },
    [setRecentSlugs]
  );

  const addPurchases = useCallback(
    (newItems: PurchasedLicenseItem[]) => {
      if (user && backendSnapshot?.userId === user.id) {
        setBackendSnapshot((prev) =>
          prev
            ? {
                ...prev,
                items: [
                  ...newItems,
                  ...prev.items.filter(
                    (p) => !newItems.some((n) => n.licenseKey === p.licenseKey)
                  ),
                ],
              }
            : prev
        );
        return;
      }
      setLocalPurchases((prev) => [...newItems, ...prev]);
    },
    [user, backendSnapshot, setLocalPurchases]
  );

  const incrementDownloadCount = useCallback(
    (licenseKey: string, exactCount?: number) => {
      const updateList = (list: PurchasedLicenseItem[]) =>
        list.map((item) =>
          item.licenseKey === licenseKey
            ? {
                ...item,
                downloadsUsed:
                  typeof exactCount === "number"
                    ? exactCount
                    : Math.min(item.downloadsUsed + 1, item.maxDownloads),
              }
            : item
        );

      setBackendSnapshot((prev) =>
        prev ? { ...prev, items: updateList(prev.items) } : prev
      );
      setLocalPurchases(updateList);
    },
    [setLocalPurchases]
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      wishlistIds,
      recentSlugs,
      purchases,
      isBackendSynced,
      isSyncingLicenses,
      isWishlistDrawerOpen,
      openWishlistDrawer,
      closeWishlistDrawer,
      toggleWishlist,
      addToWishlist,
      removeFromWishlist,
      isWishlisted,
      recordProductView,
      addPurchases,
      syncBackendLicenses,
      incrementDownloadCount,
    }),
    [
      wishlistIds,
      recentSlugs,
      purchases,
      isBackendSynced,
      isSyncingLicenses,
      isWishlistDrawerOpen,
      openWishlistDrawer,
      closeWishlistDrawer,
      toggleWishlist,
      addToWishlist,
      removeFromWishlist,
      isWishlisted,
      recordProductView,
      addPurchases,
      syncBackendLicenses,
      incrementDownloadCount,
    ]
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error("useLibrary must be used within LibraryProvider");
  }
  return ctx;
}
