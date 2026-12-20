/**
 * ============================================================================
 * FILE: src/components/product-detail/BundleDetailClient.tsx
 * PURPOSE: Client page orchestrator for digital bundle detail views, rendering
 *          the bundle hero, included pack links, wishlist/share actions,
 *          sticky purchase rail, express checkout modal, and cart drawer.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the bundle detail page layout, included-items list, or copy
 * - Adjusting default bundle license tier selection or bundle cart payloads
 *
 * DO NOT MODIFY HERE FOR:
 * - Purchase card UI, tier pricing display, or button styling — see StickyPurchaseRail.tsx
 * - Express checkout form validation or payment simulation — see QuickBuyModal.tsx
 * - Single-product detail pages and editorial guides — see ProductDetailClient.tsx
 * ============================================================================
 */
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Heart, Share2, Sparkles } from "lucide-react";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { QuickBuyModal } from "@/components/product-detail/QuickBuyModal";
import { StickyPurchaseRail } from "@/components/product-detail/StickyPurchaseRail";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ProductTagBadge } from "@/components/storefront/ProductCard";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { resolveTierPrice } from "@/lib/formatPrice";
import { useRequireAuth } from "@/lib/useRequireAuth";
import type { Bundle, LicenseTier } from "@/types/store";

export function BundleDetailClient({ bundle }: { bundle: Bundle }) {
  const { user, requireAuth } = useRequireAuth();
  const { addItem } = useCart();
  const { formatProductPrice } = useCurrency();
  const { isWishlisted, toggleWishlist } = useLibrary();
  const { showToast } = useToast();
  // [CONFIG]: Default license tier pre-selected on bundle pages ("commercial" vs "personal")
  const [selectedTier, setSelectedTier] = useState<LicenseTier>("commercial");
  const [isQuickBuyOpen, setIsQuickBuyOpen] = useState(false);

  const saved = Boolean(user) && isWishlisted(bundle.id);

  const buildPayload = () => ({
    itemId: bundle.id,
    itemType: "bundle" as const,
    slug: bundle.slug,
    title: bundle.title,
    thumbnailUrl: bundle.coverImageUrl,
    licenseTier: selectedTier,
    unitPriceUsd: resolveTierPrice(bundle.pricing, "USD", selectedTier),
    unitPriceInr: resolveTierPrice(bundle.pricing, "INR", selectedTier),
  });

  const handleAddToCart = () => {
    if (!requireAuth("Sign in to add bundles to your cart")) return;
    addItem(buildPayload());
    showToast(`Added "${bundle.title}" to cart`);
  };
  const handleBuyNow = () => {
    if (!requireAuth("Sign in to purchase bundles and save licenses")) return;
    setIsQuickBuyOpen(true);
  };

  const handleToggleWishlist = () => {
    if (!requireAuth("Sign in to save bundles to your wishlist")) return;
    toggleWishlist(bundle.id);
    showToast(
      saved ? "Removed from Wishlist" : "Saved to Wishlist",
      saved ? "info" : "success"
    );
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Bundle link copied to clipboard");
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col">
      <StoreNavbar showScrollProgress />

      <main className="flex-1 mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Bundle Breakdown */}
          <div className="lg:col-span-8 min-w-0 space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <ProductTagBadge
                    label={`BUNDLE · ${bundle.savingsBadge}`}
                    variant="bundle"
                  />
                  <span className="rounded-full border border-[var(--border-subtle)] bg-surface px-3 py-1 font-mono text-[11px] text-text-secondary">
                    {bundle.totalAssetsLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    aria-label={
                      saved
                        ? "Remove bundle from wishlist"
                        : "Save bundle to wishlist"
                    }
                    className={cn(
                      "apple-press inline-flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer",
                      saved
                        ? "border-rose-400/40 bg-rose-500/15 text-rose-400"
                        : "border-[var(--border-subtle)] bg-surface text-text-secondary hover:border-[var(--border-hover)]"
                    )}
                  >
                    <Heart className={cn("h-4 w-4", saved && "fill-current")} />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Copy bundle link"
                    className="apple-press inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl leading-[1.08] tracking-tight text-text-primary">
                {bundle.title}
              </h1>
              <p className="text-base text-text-secondary leading-relaxed max-w-2xl">
                {bundle.subtitle}
              </p>
            </div>

            <div className="skeleton-shimmer relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
              <Image
                src={bundle.coverImageUrl}
                alt={bundle.title}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                priority
                className="object-cover"
              />
            </div>

            <section id="included-packs" className="scroll-mt-24 space-y-4">
              <h2 className="font-serif text-3xl text-text-primary">
                Included Digital Packs &amp; Setup Guides
              </h2>
              <div className="editorial-card rounded-2xl divide-y divide-[var(--border-subtle)] px-5">
                {(bundle.includedItems ?? []).map((item) => (
                  <Link
                    key={item.productId}
                    href={`/products/${item.productSlug}`}
                    className="group flex items-center justify-between gap-4 py-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-xs text-text-muted w-6 shrink-0">
                        {item.orderNumber}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-primary group-hover:underline truncate">
                          {item.title}
                        </p>
                        <p className="text-xs font-mono text-text-muted">
                          {item.metaLabel}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-text-secondary group-hover:text-text-primary shrink-0">
                      Guide &amp; Specs <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>

              <div className="editorial-card rounded-2xl p-5 flex items-start gap-3 text-sm text-text-secondary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[var(--accent-verified)] shrink-0" />
                <p>
                  Buying this bundle unlocks all included packs simultaneously
                  inside your <span className="text-text-primary">My Library</span>{" "}
                  with one unified commercial license key.
                </p>
              </div>
            </section>
          </div>

          {/* Right Purchase Rail */}
          {/* [CONFIG]: Sticky rail top offset below StoreNavbar (lg:top-20) */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 lg:self-start">
            <StickyPurchaseRail
              title={bundle.title}
              pricing={bundle.pricing}
              selectedTier={selectedTier}
              onSelectTier={setSelectedTier}
              onBuyNow={handleBuyNow}
              onAddToCart={handleAddToCart}
              showEditorialLinks={false}
            />
          </div>
        </div>
      </main>

      <EditorialFooter />

      {/* Bundle Page Floating Bottom Dock (matches ProductDetailClient) */}
      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 max-w-[calc(100vw-1.5rem)]">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            aria-label="Back to store home"
            className="glass-panel apple-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-primary hover:scale-105 hover:border-[var(--border-hover)]"
          >
            <BrandLogo className="h-5 w-5" />
          </Link>

          <div className="glass-panel flex h-11 items-center gap-1 rounded-full px-1.5 sm:px-2">
            <a
              href="#included-packs"
              className="apple-press inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent-warm" />
              <span>Included Packs</span>
            </a>

            <button
              type="button"
              onClick={handleBuyNow}
              className="apple-press inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill-active)] px-3.5 sm:px-4 py-1.5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <span>
                Buy Now · {formatProductPrice(bundle.pricing, selectedTier)}
              </span>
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

      <CartDrawer />
    </div>
  );
}
