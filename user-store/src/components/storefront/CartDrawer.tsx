/**
 * ============================================================================
 * FILE: src/components/storefront/CartDrawer.tsx
 * PURPOSE: Slide-over shopping cart drawer showing added products/bundles,
 *          license tiers, move-to-wishlist/remove actions, live subtotal, and
 *          Safe Checkout navigation.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the slide-over cart drawer UI, empty state, or item row actions
 * - Adjusting cart subtotal footer messaging or checkout link target
 *
 * DO NOT MODIFY HERE FOR:
 * - Cart state persistence, add/remove logic, or subtotal calculation (see src/context/CartContext.tsx)
 * - Currency price resolution (see src/lib/formatPrice.ts)
 * - Wishlist drawer UI (see src/components/storefront/WishlistDrawer.tsx)
 * ============================================================================
 */

"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { resolveCartItemPrice } from "@/lib/formatPrice";
import { useEscapeKey } from "@/lib/useEscapeKey";
import type { CartItem } from "@/types/store";

export function CartDrawer() {
  const { user } = useAuth();
  const { items, isDrawerOpen, closeDrawer, removeItem, getSubtotal } =
    useCart();
  const { currency, format } = useCurrency();
  const { addToWishlist } = useLibrary();
  const { showToast } = useToast();

  useEscapeKey(isDrawerOpen && Boolean(user), closeDrawer);

  if (!isDrawerOpen || !user) return null;

  const subtotal = getSubtotal(currency);

  const handleMoveToWishlist = (item: CartItem) => {
    addToWishlist(item.itemId);
    removeItem(item.itemId);
    showToast(`Moved "${item.title}" to Wishlist`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/60 backdrop-blur-md transition-opacity"
      />

      <aside className="animate-drawer-in relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-2xl backdrop-saturate-180 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 sm:px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-text-primary" />
            <h2 className="text-sm font-semibold text-text-primary">
              Your Vault Cart ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="apple-press rounded-full p-1.5 text-text-muted hover:bg-surface hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-3">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center space-y-3 py-12">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface">
                <ShoppingBag className="h-5 w-5 text-text-muted" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-text-primary">
                  Your cart is empty
                </p>
                <p className="text-xs text-text-muted max-w-xs">
                  Add digital avatars, graphics, UI kits, or curated bundles for
                  instant download.
                </p>
              </div>
            </div>
          ) : (
            items.map((item) => {
              const price = resolveCartItemPrice(item, currency);
              const href =
                item.itemType === "bundle"
                  ? `/bundles/${item.slug}`
                  : `/products/${item.slug}`;

              return (
                <div
                  key={item.itemId}
                  className="editorial-card rounded-2xl p-3 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <Link
                      href={href}
                      onClick={closeDrawer}
                      className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)]"
                    >
                      <Image
                        src={item.thumbnailUrl}
                        alt={item.title}
                        fill
                        className="object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={href}
                        onClick={closeDrawer}
                        className="block text-xs font-semibold text-text-primary hover:underline truncate"
                      >
                        {item.title}
                      </Link>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="rounded-full bg-[var(--bg-pill)] px-2 py-0.5 text-[10px] font-mono uppercase text-text-secondary">
                          {item.licenseTier}
                        </span>
                        <span className="text-sm font-mono font-bold text-accent-warm">
                          {format(price)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                    <button
                      type="button"
                      onClick={() => handleMoveToWishlist(item)}
                      className="apple-press inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium text-text-secondary hover:bg-surface-elevated hover:text-text-primary cursor-pointer"
                    >
                      <Heart className="h-3 w-3 text-rose-400" />
                      <span>Move to Wishlist</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        removeItem(item.itemId);
                        showToast("Removed from cart", "info");
                      }}
                      aria-label={`Remove ${item.title}`}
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
        {items.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-surface/70 px-5 sm:px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">Subtotal ({currency})</span>
              <span className="font-mono text-xl font-bold text-text-primary">
                {format(subtotal)}
              </span>
            </div>

            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="apple-press flex w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 py-3 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 shadow-lg"
            >
              <span>Proceed to Safe Checkout</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-verified)]" />
              Instant encrypted zip &amp; verified license key
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
