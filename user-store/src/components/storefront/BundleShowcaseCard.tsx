/**
 * ============================================================================
 * FILE: src/components/storefront/BundleShowcaseCard.tsx
 * PURPOSE: Wide editorial showcase card for curated bundles on the homepage,
 *          pairing a cover artwork panel with the numbered included-items list,
 *          wishlist toggle, quick-add-to-cart, and Buy Now modal trigger.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the bundle showcase card layout, included-items list, or cover CTA
 * - Adjusting the default license tier or Buy Now price button trigger behavior
 *
 * DO NOT MODIFY HERE FOR:
 * - Tag badge visual variants (see ProductTagBadge in src/components/storefront/ProductCard.tsx)
 * - QuickBuy modal checkout flow (see src/components/product-detail/QuickBuyModal.tsx)
 * - Bundle catalog data (see src/services/catalogService.ts)
 * ============================================================================
 */

"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { QuickBuyModal } from "@/components/product-detail/QuickBuyModal";
import { ProductTagBadge } from "@/components/storefront/ProductCard";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { convertBaseAmount } from "@/lib/formatPrice";
import { useRequireAuth } from "@/lib/useRequireAuth";
import type { Bundle, LicenseTier } from "@/types/store";

interface BundleShowcaseCardProps {
  bundle: Bundle;
}

export function BundleShowcaseCard({ bundle }: BundleShowcaseCardProps) {
  const { user, requireAuth } = useRequireAuth();
  const { currency, format, formatProductPrice } = useCurrency();
  const { addItem, hasItem } = useCart();
  const { isWishlisted, toggleWishlist } = useLibrary();
  const { showToast } = useToast();

  // [CONFIG]: Default license tier selected when opening QuickBuyModal for bundles.
  const [selectedTier, setSelectedTier] = useState<LicenseTier>("commercial");
  const [isQuickBuyOpen, setIsQuickBuyOpen] = useState(false);

  const saved = Boolean(user) && isWishlisted(bundle.id);
  const inCart = Boolean(user) && hasItem(bundle.id);
  const compareAt =
    bundle.pricing.compareAtUsd && bundle.pricing.compareAtInr
      ? convertBaseAmount(
          bundle.pricing.compareAtUsd,
          bundle.pricing.compareAtInr,
          currency
        )
      : undefined;

  const handleQuickAddBundle = () => {
    if (!requireAuth("Sign in to add bundles to your cart")) return;
    addItem({
      itemId: bundle.id,
      itemType: "bundle",
      slug: bundle.slug,
      title: bundle.title,
      thumbnailUrl: bundle.coverImageUrl,
      licenseTier: "commercial",
      unitPriceUsd: bundle.pricing.usd,
      unitPriceInr: bundle.pricing.inr,
    });
    showToast(`Added "${bundle.title}" to cart`);
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!requireAuth("Sign in to save bundles to your wishlist")) return;
    toggleWishlist(bundle.id);
    showToast(
      saved ? "Removed from Wishlist" : "Saved to Wishlist",
      saved ? "info" : "success"
    );
  };

  return (
    <article className="editorial-card editorial-card-interactive rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-stretch border-accent-warm/25">
      {/* Left Artwork Cover Card — Entire cover navigates to bundle page (Wishlist sits above via z-20) */}
      <div className="skeleton-shimmer group/cover lg:col-span-4 min-w-0 relative min-h-[220px] overflow-hidden rounded-xl sm:rounded-2xl border border-[var(--border-subtle)] flex flex-col justify-between p-5">
        <Image
          src={bundle.coverImageUrl}
          alt={bundle.title}
          fill
          sizes="(max-width: 1024px) 100vw, 33vw"
          className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#121211]/92 via-[#121211]/45 to-transparent"
        />

        <Link
          href={`/bundles/${bundle.slug}`}
          aria-label={`Open ${bundle.title}`}
          className="absolute inset-0 z-10 rounded-xl sm:rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-warm"
        />

        {/* Top Row: Consistent Gold Bundle Tag + Wishlist Heart */}
        <div className="relative z-20 pointer-events-none flex items-center justify-between gap-2">
          <ProductTagBadge
            label={`BUNDLE · ${bundle.savingsBadge}`}
            variant="bundle"
          />

          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={
              saved ? "Remove bundle from wishlist" : "Save bundle to wishlist"
            }
            className={cn(
              "apple-press pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md cursor-pointer",
              saved
                ? "bg-white text-rose-600 border-white scale-105 shadow-sm"
                : "bg-black/45 text-white border-white/20 hover:bg-black/70"
            )}
          >
            <Heart className={cn("h-3.5 w-3.5", saved && "fill-current")} />
          </button>
        </div>

        {/* Bottom Cover Info + Open Bundle CTA */}
        <div className="relative z-10 pointer-events-none space-y-2.5 pt-8 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cover:-translate-y-0.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#D6D2C9]">
            {bundle.totalAssetsLabel}
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl leading-[1.08] text-[#F4F2ED]">
            {bundle.title}
          </h3>
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#F4F2ED] transition-colors group-hover/cover:bg-black group-hover/cover:border-white/30">
              <span>Open Bundle</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/cover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>

      {/* Right Numbered Item List + Right-Aligned Highlighted Price & Cart */}
      <div className="lg:col-span-8 min-w-0 flex flex-col justify-between px-2 sm:px-4 py-1">
        <div className="divide-y divide-[var(--border-subtle)]">
          {(bundle.includedItems ?? []).map((item, idx) => (
            <Link
              key={item.productId}
              href={`/products/${item.productSlug}`}
              className="group flex items-center justify-between gap-3 sm:gap-4 py-3 text-xs sm:text-sm rounded-lg px-2 hover:bg-surface-elevated/60 transition-colors"
            >
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <span className="font-mono text-xs text-text-muted w-6 shrink-0">
                  {item.orderNumber}
                </span>
                <span
                  className={
                    idx === 0
                      ? "font-medium text-text-primary transition-transform duration-200 group-hover:translate-x-0.5 truncate"
                      : "text-text-secondary group-hover:text-text-primary transition-transform duration-200 group-hover:translate-x-0.5 truncate"
                  }
                >
                  {item.title}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10px] sm:text-[11px] text-text-muted group-hover:text-text-secondary">
                {item.metaLabel}
              </span>
            </Link>
          ))}
        </div>

        {/* Right Footer Row: Commercial License Note + Highlighted Price + Add to Cart */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
          <Link
            href={`/bundles/${bundle.slug}`}
            className="font-mono text-[11px] text-text-muted hover:text-text-primary transition-colors"
          >
            Unified Commercial License · Instant Zip
          </Link>

          <div className="flex items-center gap-2.5 ml-auto">
            {compareAt && (
              <span className="font-mono text-sm text-text-muted line-through">
                {format(compareAt)}
              </span>
            )}
            {/* [CONFIG]: Buy Now price pill trigger — opens QuickBuyModal pre-set to commercial tier */}
            <button
              type="button"
              onClick={() => {
                if (
                  !requireAuth("Sign in to purchase bundles and save licenses")
                ) {
                  return;
                }
                setSelectedTier("commercial");
                setIsQuickBuyOpen(true);
              }}
              aria-label={`Buy ${bundle.title} now for ${formatProductPrice(bundle.pricing)}`}
              title="Buy Bundle Now"
              className="apple-press rounded-full border border-accent-warm/45 bg-accent-warm/15 px-4 py-1.5 font-mono text-base sm:text-lg font-bold tracking-tight text-accent-warm shadow-sm cursor-pointer transition-colors hover:border-accent-warm hover:bg-accent-warm hover:text-[#161615]"
            >
              {formatProductPrice(bundle.pricing)}
            </button>
            <button
              type="button"
              onClick={handleQuickAddBundle}
              aria-label={
                inCart ? `${bundle.title} is in cart` : `Add ${bundle.title} to cart`
              }
              title={inCart ? "In Cart" : "Add Bundle to Cart"}
              className={cn(
                "apple-press inline-flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer",
                inCart
                  ? "bg-white text-[#161615] border-white shadow-sm"
                  : "border-[var(--border-subtle)] bg-surface-elevated text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary"
              )}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <QuickBuyModal
        isOpen={isQuickBuyOpen}
        onClose={() => setIsQuickBuyOpen(false)}
        itemId={bundle.id}
        itemType="bundle"
        slug={bundle.slug}
        title={bundle.title}
        thumbnailUrl={bundle.coverImageUrl}
        pricing={bundle.pricing}
        selectedTier={selectedTier}
        onSelectTier={setSelectedTier}
      />
    </article>
  );
}
