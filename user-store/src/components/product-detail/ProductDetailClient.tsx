/**
 * ============================================================================
 * FILE: src/components/product-detail/ProductDetailClient.tsx
 * PURPOSE: Main client orchestrator for individual product detail pages.
 *          Coordinates hero metadata, quick-buy / free-unlock flows, slider
 *          and lightbox state, editorial sections, sticky rail, and floating dock.
 *
 * MODIFY THIS FILE WHEN:
 * - Reordering product detail page sections or updating the floating bottom dock
 * - Changing free-product instant unlock behavior, wishlist/share actions, or default tier
 *
 * DO NOT MODIFY HERE FOR:
 * - Scroll-spy IntersectionObserver thresholds or outline nav items — see StickyPurchaseRail.tsx
 * - Express checkout form, promo codes, or Razorpay simulation UI — see QuickBuyModal.tsx
 * - Spec grid labels or clickable price pill rendering — see ProductSpecGrid.tsx
 * ============================================================================
 */
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Lightbulb,
  Share2,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { HowToSetupGuide } from "@/components/product-detail/HowToSetupGuide";
import { ProductAccordion } from "@/components/product-detail/ProductAccordion";
import { ProductHeroSlider } from "@/components/product-detail/ProductHeroSlider";
import { ProductSpecGrid } from "@/components/product-detail/ProductSpecGrid";
import { QuickBuyModal } from "@/components/product-detail/QuickBuyModal";
import { QuickPreviewModal } from "@/components/product-detail/QuickPreviewModal";
import { StickyPurchaseRail } from "@/components/product-detail/StickyPurchaseRail";
import { VerifiedReviewsSection } from "@/components/product-detail/VerifiedReviewsSection";
import { WhatsInsideCard } from "@/components/product-detail/WhatsInsideCard";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ProductCard } from "@/components/storefront/ProductCard";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { resolveTierPrice } from "@/lib/formatPrice";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { getAllProducts, pickRelatedProducts } from "@/services/catalogService";
import { useStoreCheckout } from "@/lib/useStoreCheckout";
import type { LicenseTier, Product } from "@/types/store";

interface ProductDetailClientProps {
  product: Product;
  recommendedProducts?: Product[];
}

export function ProductDetailClient({
  product,
  recommendedProducts,
}: ProductDetailClientProps) {
  const { user, requireAuth } = useRequireAuth();
  const { addItem } = useCart();
  const { formatProductPrice } = useCurrency();
  const { showToast } = useToast();
  const { runCheckout } = useStoreCheckout();
  const {
    isWishlisted,
    toggleWishlist,
    recordProductView,
  } = useLibrary();

  // [CONFIG]: Default license tier selected when landing on a product page
  const [selectedTier, setSelectedTier] = useState<LicenseTier>("personal");
  const [previewStartIndex, setPreviewStartIndex] = useState(0);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isQuickBuyOpen, setIsQuickBuyOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showBottomDock, setShowBottomDock] = useState(false);

  useEffect(() => {
    recordProductView(product.slug);
  }, [product.slug, recordProductView]);

  // [CONFIG]: Reveal floating bottom dock only after scrolling past the first viewport ("page 2+")
  useEffect(() => {
    const handleScroll = () => {
      const revealThreshold = Math.min(440, window.innerHeight * 0.55);
      setShowBottomDock(window.scrollY > revealThreshold);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const relatedProducts =
    recommendedProducts && recommendedProducts.length > 0
      ? recommendedProducts
      : pickRelatedProducts(getAllProducts(), product, 3);

  const saved = Boolean(user) && isWishlisted(product.id);

  const buildCartPayload = () => ({
    itemId: product.id,
    itemType: "product" as const,
    slug: product.slug,
    title: product.title,
    thumbnailUrl: product.previewMedia.thumbnailUrl,
    licenseTier: selectedTier,
    unitPriceUsd: resolveTierPrice(product.pricing, "USD", selectedTier),
    unitPriceInr: resolveTierPrice(product.pricing, "INR", selectedTier),
  });

  const handleAddToCart = () => {
    if (!requireAuth("Sign in to add items to your cart")) return;
    addItem(buildCartPayload());
    showToast(`Added "${product.title}" to cart`);
  };

  const handleToggleWishlist = () => {
    if (!requireAuth("Sign in to save items to your wishlist")) return;
    toggleWishlist(product.id);
    showToast(
      saved ? "Removed from Wishlist" : "Saved to Wishlist",
      saved ? "info" : "success"
    );
  };

  const handleBuyNow = async () => {
    if (
      !requireAuth(
        product.isFree
          ? "Sign in to unlock free packs in your downloads"
          : "Sign in to purchase and save licenses to your account"
      )
    ) {
      return;
    }

    if (product.isFree) {
      // [CONFIG]: Free sample packs unlock via server DB API and auto-start download in /library?unlocked=1
      await runCheckout({ items: [buildCartPayload()] });
      return;
    }
    setIsQuickBuyOpen(true);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      showToast("Product link copied to clipboard");
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col">
      <StoreNavbar showScrollProgress />

      <main className="flex-1 mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6 pt-4 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Editorial Column (Product + Blog + Setup Guide) */}
          <div className="lg:col-span-8 min-w-0 space-y-4 sm:space-y-7">
            {/* Title & Creator Block (Mobile 1st-Screen Priority) */}
            <div className="space-y-2.5 sm:space-y-3.5">
              <h1 className="font-serif text-[28px] leading-[1.1] sm:text-5xl sm:leading-[1.08] tracking-tight text-text-primary">
                {product.title}
              </h1>

              <p className="text-xs sm:text-base text-text-secondary leading-relaxed max-w-2xl line-clamp-2 sm:line-clamp-none">
                {product.tagline}
              </p>

              {/* Single-Line Creator Info + Right-Aligned Wishlist & Share */}
              <div className="flex items-center justify-between gap-2.5 pt-0.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Image
                    src={product.creator.avatarUrl}
                    alt={product.creator.name}
                    width={32}
                    height={32}
                    className="h-8 w-8 shrink-0 rounded-full border border-[var(--border-subtle)]"
                  />
                  <div className="min-w-0 text-xs">
                    <p className="font-medium text-text-primary inline-flex items-center gap-1 truncate max-w-full">
                      <span className="truncate">{product.creator.name}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent-warm" />
                    </p>
                    <p className="text-[11px] text-text-muted truncate">
                      {(product.stats?.rating ?? 4.9).toFixed(1)} ★ ({product.stats?.reviewsCount ?? 0}) ·{" "}
                      {product.stats?.buyersCount ?? 0}+ buyers
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    aria-label={saved ? "Remove from wishlist" : "Save product"}
                    title={saved ? "Saved in Wishlist" : "Save to Wishlist"}
                    className={cn(
                      "apple-press inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-colors cursor-pointer",
                      saved
                        ? "border-rose-400/40 bg-rose-500/15 text-rose-400"
                        : "border-[var(--border-subtle)] bg-surface text-text-secondary hover:border-[var(--border-hover)]"
                    )}
                  >
                    <Heart className={cn("h-3.5 w-3.5 sm:h-4 sm:w-4", saved && "fill-current")} />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share product link"
                    title="Copy product link"
                    className="apple-press inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-surface text-xs text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary transition-colors cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline font-mono text-[11px]">
                      {copiedLink ? "Copied" : "Share"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Hero Product Visual Showcase Slider */}
            <ProductHeroSlider
              title={product.title}
              images={product.previewMedia.galleryUrls}
              fileFormats={product.specs.fileFormats}
              onInspectPreview={(idx) => {
                setPreviewStartIndex(idx);
                setIsPreviewOpen(true);
              }}
            />

            {/* Mobile First-Screen Purchase Box — Left: License & Add to Cart | Right: Price & Buy Now */}
            <div className="lg:hidden editorial-card rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2.5">
                {!product.isFree ? (
                  <div className="inline-flex flex-wrap rounded-full border border-[var(--border-subtle)] bg-surface p-0.5 min-w-0">
                    {(["personal", "commercial"] as const).map((tier) => {
                      const active = selectedTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setSelectedTier(tier)}
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[10px] font-medium capitalize transition-colors cursor-pointer",
                            active
                              ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)]"
                              : "text-text-secondary hover:text-text-primary"
                          )}
                        >
                          {tier}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="font-mono text-[11px] text-text-secondary">
                    Instant Zip Access
                  </span>
                )}

                <p className="font-serif text-3xl font-semibold leading-none text-accent-warm shrink-0 text-right">
                  {formatProductPrice(product.pricing, selectedTier)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {!product.isFree && (
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="apple-press flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-surface-elevated px-4 text-xs font-medium text-text-primary hover:border-[var(--border-hover)] cursor-pointer"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>Add to Cart</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="apple-press flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--bg-pill-active)] px-4 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 shadow-lg cursor-pointer"
                >
                  <span>{product.isFree ? "Unlock Free Now" : "Buy Now"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* 2x3 Spec Grid */}
            <ProductSpecGrid
              product={product}
              selectedTier={selectedTier}
              onPriceClick={handleBuyNow}
            />

            {/* 30 Second Summary */}
            {/* [CONFIG]: Scroll-spy target section ID ("summary-30s") paired with StickyPurchaseRail navItems */}
            <section id="summary-30s" className="scroll-mt-24 space-y-3">
              <h2 className="font-serif text-3xl text-text-primary">
                30 Second Summary
              </h2>
              <div className="space-y-3 text-sm sm:text-base leading-relaxed text-text-secondary">
                {(product.summary30Sec ?? []).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </section>

            {/* What's Inside & Architecture Card */}
            {/* [CONFIG]: Scroll-spy target section ID ("whats-inside") paired with StickyPurchaseRail navItems */}
            <section id="whats-inside" className="scroll-mt-24 space-y-5">
              <h2 className="font-serif text-3xl text-text-primary">
                What&apos;s Inside
              </h2>

              <WhatsInsideCard product={product} />

              <ul className="space-y-2.5 text-sm sm:text-base text-text-secondary">
                {(product.whatsIncluded ?? []).map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-accent-warm shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Compatibility Callout Card */}
            <div className="editorial-card rounded-2xl p-5 space-y-2">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Lightbulb className="h-4 w-4 text-accent-warm" />
                <span>Compatibility &amp; Requirements</span>
              </p>
              <p className="text-sm text-text-secondary">
                Tested and verified for{" "}
                <span className="text-text-primary font-medium">
                  {product.specs.compatibility}
                </span>
                . Includes{" "}
                <span className="font-mono text-xs text-text-primary">
                  {(product.specs?.fileFormats ?? []).join(", ")}
                </span>{" "}
                with clean folder documentation.
              </p>
            </div>

            {/* Integrated Blog Narrative + How to Setup & Use Guide + Mid-Article CTA */}
            <HowToSetupGuide
              guide={product.editorialGuide}
              pricing={product.pricing}
              isFree={product.isFree}
              selectedTier={selectedTier}
              onBuyNow={handleBuyNow}
              onAddToCart={handleAddToCart}
            />

            {/* Expandable Step Accordions */}
            <ProductAccordion sections={product.sections ?? []} />

            {/* Verified Buyer Reviews */}
            <VerifiedReviewsSection product={product} />
          </div>

          {/* Right Sticky Rail (Desktop only — Mobile has its dedicated 1st-screen Purchase Box above) */}
          {/* [CONFIG]: Sticky container offset below top navbar (lg:top-20) */}
          <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20 lg:self-start">
            <StickyPurchaseRail
              title={product.title}
              pricing={product.pricing}
              isFree={product.isFree}
              selectedTier={selectedTier}
              onSelectTier={setSelectedTier}
              onBuyNow={handleBuyNow}
              onAddToCart={handleAddToCart}
              outlineSections={product.sections ?? []}
            />
          </div>
        </div>

        {/* You Might Also Like — Full-Width Related Digital Assets */}
        {relatedProducts.length > 0 && (
          <section
            aria-label="You might also like"
            className="mt-14 pt-10 border-t border-[var(--border-subtle)] space-y-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                  DISCOVER MORE
                </p>
                <h2 className="font-serif text-3xl text-text-primary">
                  You Might Also Like
                </h2>
              </div>

              <Link
                href={`/explore?category=${product.category}`}
                className="apple-press inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
              >
                <span>Browse similar packs</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>

      <EditorialFooter />

      {/* Product Page Floating Bottom Dock — Slides up cleanly after scrolling past 1st screen */}
      <div
        aria-hidden={!showBottomDock}
        className={cn(
          "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 max-w-[calc(100vw-1.5rem)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          showBottomDock
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-24 opacity-0 pointer-events-none"
        )}
      >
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
              href="#how-to-setup"
              className="apple-press inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent-warm" />
              <span>Setup Guide</span>
            </a>

            <button
              type="button"
              onClick={handleBuyNow}
              className="apple-press inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill-active)] px-3.5 sm:px-4 py-1.5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <span>
                {product.isFree
                  ? "Get Free"
                  : `Buy Now · ${formatProductPrice(product.pricing, selectedTier)}`}
              </span>
            </button>
          </div>
        </div>
      </div>

      <QuickPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={product.title}
        images={product.previewMedia.galleryUrls}
        initialIndex={previewStartIndex}
      />

      <QuickBuyModal
        isOpen={isQuickBuyOpen}
        onClose={() => setIsQuickBuyOpen(false)}
        itemId={product.id}
        itemType="product"
        slug={product.slug}
        title={product.title}
        thumbnailUrl={product.previewMedia.thumbnailUrl}
        pricing={product.pricing}
        selectedTier={selectedTier}
        onSelectTier={setSelectedTier}
      />

      <CartDrawer />
    </div>
  );
}
