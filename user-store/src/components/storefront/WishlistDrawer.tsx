/**
 * ============================================================================
 * FILE: src/components/storefront/WishlistDrawer.tsx
 * PURPOSE: Slide-over saved wishlist drawer resolving wishlisted product and
 *          bundle IDs, showing total saved value, instant free-pack unlock,
 *          QuickBuy modal triggers, and move-to-cart actions.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating the slide-over wishlist drawer UI, empty state, or batch move-to-cart
 * - Changing how wishlist items trigger free unlock or QuickBuyModal
 *
 * DO NOT MODIFY HERE FOR:
 * - Wishlist ID persistence and toggle actions (see src/context/LibraryContext.tsx)
 * - Full-page wishlist view (see src/app/wishlist/page.tsx)
 * - Cart drawer UI (see src/components/storefront/CartDrawer.tsx)
 * ============================================================================
 */

"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Heart,
  Layers,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { QuickBuyModal } from "@/components/product-detail/QuickBuyModal";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { convertBaseAmount } from "@/lib/formatPrice";
import { useEscapeKey } from "@/lib/useEscapeKey";
import { getAllBundles, getAllProducts } from "@/services/catalogService";
import { useStoreCheckout } from "@/lib/useStoreCheckout";
import type { LicenseTier, ProductPricing } from "@/types/store";

interface WishlistDisplayEntry {
  itemId: string;
  itemType: "product" | "bundle";
  slug: string;
  href: string;
  title: string;
  subtitle: string;
  thumbnailUrl: string;
  defaultLicense: LicenseTier;
  pricing: ProductPricing;
  badgeLabel: string;
}

export function WishlistDrawer() {
  const { user } = useAuth();
  const {
    wishlistIds,
    isWishlistDrawerOpen,
    closeWishlistDrawer,
    removeFromWishlist,
  } = useLibrary();
  const { addItem } = useCart();
  const { currency, format, formatProductPrice } = useCurrency();
  const { showToast } = useToast();
  const { runCheckout } = useStoreCheckout();

  const [quickBuyEntry, setQuickBuyEntry] =
    useState<WishlistDisplayEntry | null>(null);
  const [selectedTier, setSelectedTier] = useState<LicenseTier>("personal");

  useEscapeKey(isWishlistDrawerOpen && Boolean(user), closeWishlistDrawer);

  const savedEntries = useMemo<WishlistDisplayEntry[]>(() => {
    if (wishlistIds.length === 0) return [];

    const productsById = new Map(
      getAllProducts().map((p) => [
        p.id,
        {
          itemId: p.id,
          itemType: "product" as const,
          slug: p.slug,
          href: `/products/${p.slug}`,
          title: p.title,
          subtitle: `${p.creator.name} · ${p.badge}`,
          thumbnailUrl: p.previewMedia.thumbnailUrl,
          defaultLicense: "personal" as const,
          pricing: p.pricing,
          badgeLabel: p.badge,
        },
      ])
    );

    const bundlesById = new Map(
      getAllBundles().map((b) => [
        b.id,
        {
          itemId: b.id,
          itemType: "bundle" as const,
          slug: b.slug,
          href: `/bundles/${b.slug}`,
          title: b.title,
          subtitle: `${b.totalAssetsLabel} · ${b.savingsBadge}`,
          thumbnailUrl: b.coverImageUrl,
          defaultLicense: "commercial" as const,
          pricing: b.pricing,
          badgeLabel: "BUNDLE",
        },
      ])
    );

    const resolved: WishlistDisplayEntry[] = [];
    for (const id of wishlistIds) {
      const match = bundlesById.get(id) ?? productsById.get(id);
      if (match) resolved.push(match);
    }
    return resolved;
  }, [wishlistIds]);

  const totalSavedValue = useMemo(
    () =>
      savedEntries.reduce(
        (sum, entry) =>
          sum + convertBaseAmount(entry.pricing.usd, entry.pricing.inr, currency),
        0
      ),
    [savedEntries, currency]
  );

  if (!isWishlistDrawerOpen || !user) return null;

  const moveEntryToCart = (entry: WishlistDisplayEntry) => {
    closeWishlistDrawer();
    addItem({
      itemId: entry.itemId,
      itemType: entry.itemType,
      slug: entry.slug,
      title: entry.title,
      thumbnailUrl: entry.thumbnailUrl,
      licenseTier: entry.defaultLicense,
      unitPriceUsd: entry.pricing.usd,
      unitPriceInr: entry.pricing.inr,
    });
    removeFromWishlist(entry.itemId);
    showToast(`Moved "${entry.title}" to cart`);
  };

  const handleMoveAllToCart = () => {
    if (savedEntries.length === 0) return;
    closeWishlistDrawer();
    for (const entry of savedEntries) {
      addItem({
        itemId: entry.itemId,
        itemType: entry.itemType,
        slug: entry.slug,
        title: entry.title,
        thumbnailUrl: entry.thumbnailUrl,
        licenseTier: entry.defaultLicense,
        unitPriceUsd: entry.pricing.usd,
        unitPriceInr: entry.pricing.inr,
      });
      removeFromWishlist(entry.itemId);
    }
    showToast(`Moved ${savedEntries.length} items to cart`);
  };

  const handlePriceClick = async (entry: WishlistDisplayEntry, isFree: boolean) => {
    if (isFree) {
      await runCheckout({
        items: [
          {
            itemId: entry.itemId,
            itemType: entry.itemType,
            slug: entry.slug,
            title: entry.title,
            thumbnailUrl: entry.thumbnailUrl,
            licenseTier: "personal",
            unitPriceUsd: 0,
            unitPriceInr: 0,
          },
        ],
        onSuccessCleanup: closeWishlistDrawer,
      });
      return;
    }

    setSelectedTier(entry.defaultLicense);
    setQuickBuyEntry(entry);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved wishlist"
    >
      <div
        onClick={closeWishlistDrawer}
        className="fixed inset-0 bg-black/60 backdrop-blur-md transition-opacity"
      />

      <aside className="animate-drawer-in relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-2xl backdrop-saturate-180 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 sm:px-6 py-4">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-rose-400" />
            <h2 className="text-sm font-semibold text-text-primary">
              Saved Wishlist ({savedEntries.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeWishlistDrawer}
            aria-label="Close wishlist"
            className="apple-press rounded-full p-1.5 text-text-muted hover:bg-surface hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Saved Items List */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-3">
          {savedEntries.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center space-y-3 py-12">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface">
                <Heart className="h-5 w-5 text-text-muted" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-text-primary">
                  Your wishlist is empty
                </p>
                <p className="text-xs text-text-muted max-w-xs">
                  Tap the heart icon on any digital pack, avatar, or curated
                  bundle to save it for later.
                </p>
              </div>
              <Link
                href="/explore"
                onClick={closeWishlistDrawer}
                className="apple-press mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill-active)] px-4 py-2 text-xs font-semibold text-[var(--text-inverse)]"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            savedEntries.map((entry) => {
              const formattedPrice = formatProductPrice(
                entry.pricing,
                "personal"
              );
              const isFree = formattedPrice === "Free";

              return (
                <div
                  key={entry.itemId}
                  className="editorial-card rounded-2xl p-3 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <Link
                      href={entry.href}
                      onClick={closeWishlistDrawer}
                      className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)]"
                    >
                      <Image
                        src={entry.thumbnailUrl}
                        alt={entry.title}
                        fill
                        className="object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={entry.href}
                        onClick={closeWishlistDrawer}
                        className="block text-xs font-semibold text-text-primary hover:text-accent-warm transition-colors truncate"
                      >
                        {entry.title}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-text-muted truncate flex items-center gap-1">
                        {entry.itemType === "bundle" && (
                          <Layers className="h-3 w-3 shrink-0 text-accent-warm" />
                        )}
                        <span className="truncate">{entry.subtitle}</span>
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handlePriceClick(entry, isFree)}
                          title={isFree ? "Get Free Now" : "Buy Now"}
                          className={cn(
                            "apple-press rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold tracking-tight cursor-pointer transition-colors",
                            isFree
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                              : "border-accent-warm/45 bg-accent-warm/15 text-accent-warm hover:border-accent-warm hover:bg-accent-warm hover:text-[#161615]"
                          )}
                        >
                          {formattedPrice}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                    <button
                      type="button"
                      onClick={() => moveEntryToCart(entry)}
                      className="apple-press inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium text-text-secondary hover:bg-surface-elevated hover:text-text-primary cursor-pointer"
                    >
                      <ShoppingBag className="h-3 w-3 text-accent-warm" />
                      <span>Move to Cart</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        removeFromWishlist(entry.itemId);
                        showToast("Removed from Wishlist", "info");
                      }}
                      aria-label={`Remove ${entry.title} from wishlist`}
                      className="apple-press inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-text-muted hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {savedEntries.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-surface/70 px-5 sm:px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">
                Saved Value ({currency})
              </span>
              <span className="font-mono text-xl font-bold text-text-primary">
                {totalSavedValue > 0 ? format(totalSavedValue) : "Free"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleMoveAllToCart}
              className="apple-press flex w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 py-3 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 shadow-lg cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Move All to Cart</span>
            </button>

            <Link
              href="/wishlist"
              onClick={closeWishlistDrawer}
              className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-text-muted hover:text-text-primary transition-colors py-1"
            >
              <span>Open Full Wishlist Page</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        )}
      </aside>

      {quickBuyEntry && (
        <QuickBuyModal
          isOpen={Boolean(quickBuyEntry)}
          onClose={() => setQuickBuyEntry(null)}
          itemId={quickBuyEntry.itemId}
          itemType={quickBuyEntry.itemType}
          slug={quickBuyEntry.slug}
          title={quickBuyEntry.title}
          thumbnailUrl={quickBuyEntry.thumbnailUrl}
          pricing={quickBuyEntry.pricing}
          selectedTier={selectedTier}
          onSelectTier={setSelectedTier}
        />
      )}
    </div>
  );
}
