/**
 * ============================================================================
 * FILE: src/components/storefront/ProductCard.tsx
 * PURPOSE: Exports `ProductTagBadge`, `ProductCard`, and `BundleGridCard` for
 *          catalog grids — handling category/bundle/free tag badges, wishlist
 *          and quick-add toggles, instant free-pack Library unlock, and
 *          QuickBuyModal price triggers.
 *
 * MODIFY THIS FILE WHEN:
 * - Customizing card tag badge styles (`ProductTagBadge`), card metadata, or
 *   free-item instant-unlock / Buy Now price button behavior
 * - Adjusting grid card layout for products or bundles
 *
 * DO NOT MODIFY HERE FOR:
 * - Wide homepage bundle showcase layout (see src/components/storefront/BundleShowcaseCard.tsx)
 * - QuickBuy modal internals (see src/components/product-detail/QuickBuyModal.tsx)
 * - Simulated checkout logic (see src/services/checkoutService.ts)
 * ============================================================================
 */

"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Cpu,
  Gift,
  Heart,
  Layers,
  LayoutTemplate,
  Palette,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import { QuickBuyModal } from "@/components/product-detail/QuickBuyModal";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { useStoreCheckout } from "@/lib/useStoreCheckout";
import type {
  Bundle,
  LicenseTier,
  Product,
  ProductCategory,
  ProductPricing,
} from "@/types/store";

type TagVariant =
  | "bundle"
  | "free"
  | "digital-avatars"
  | "graphics-kits"
  | "ui-templates"
  | "ai-systems";

function resolveTagVariant(
  category: ProductCategory | undefined,
  isFree?: boolean,
  isBundle?: boolean
): TagVariant {
  if (isBundle) return "bundle";
  if (isFree) return "free";
  return category ?? "digital-avatars";
}

// [CONFIG]: Visual badge styles for bundle, freebie, and category product tags.
export function ProductTagBadge({
  label,
  variant,
  isBestseller,
}: {
  label: string;
  variant: TagVariant;
  isBestseller?: boolean;
}) {
  if (variant === "bundle") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F4D38B] to-[#DFAC4E] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#161615] shadow-[0_8px_20px_-4px_rgba(230,194,122,0.55)] ring-1 ring-white/40">
        <Layers className="h-3 w-3" />
        <span>{label}</span>
      </span>
    );
  }

  if (variant === "free") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/75 backdrop-blur-xl border border-emerald-400/40 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-200 shadow-lg">
        <Gift className="h-3 w-3 text-emerald-300" />
        <span>{label}</span>
      </span>
    );
  }

  const categoryMeta: Record<
    Exclude<TagVariant, "bundle" | "free">,
    { icon: typeof Sparkles; accent: string; border: string }
  > = {
    "digital-avatars": {
      icon: Sparkles,
      accent: "text-[#F2A7C3]",
      border: "border-[#F2A7C3]/30",
    },
    "graphics-kits": {
      icon: Palette,
      accent: "text-[#F6D592]",
      border: "border-[#F6D592]/30",
    },
    "ui-templates": {
      icon: LayoutTemplate,
      accent: "text-[#9BD4C2]",
      border: "border-[#9BD4C2]/30",
    },
    "ai-systems": {
      icon: Cpu,
      accent: "text-[#C9A8F5]",
      border: "border-[#C9A8F5]/30",
    },
  };

  const meta = categoryMeta[variant];
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-xl border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[#F4F2ED] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_18px_-6px_rgba(0,0,0,0.65)]",
        meta.border
      )}
    >
      <Icon className={cn("h-3 w-3 shrink-0", meta.accent)} />
      <span>{label}</span>
      {isBestseller && (
        <Star
          aria-label="Bestseller"
          className="h-2.5 w-2.5 fill-current text-accent-warm shrink-0"
        />
      )}
    </span>
  );
}

interface CatalogCardShellProps {
  itemId: string;
  itemType: "product" | "bundle";
  slug: string;
  href: string;
  title: string;
  subtitle: string;
  metaText: string;
  thumbnailUrl: string;
  badge: string;
  tagVariant: TagVariant;
  isBestseller?: boolean;
  highlightCard?: boolean;
  avatarUrl?: string;
  pricing: ProductPricing;
  defaultLicense: LicenseTier;
}

function CatalogCardShell({
  itemId,
  itemType,
  slug,
  href,
  title,
  subtitle,
  metaText,
  thumbnailUrl,
  badge,
  tagVariant,
  isBestseller,
  highlightCard = false,
  avatarUrl,
  pricing,
  defaultLicense,
}: CatalogCardShellProps) {
  const { user, requireAuth } = useRequireAuth();
  const { formatProductPrice } = useCurrency();
  const { isWishlisted, toggleWishlist } = useLibrary();
  const { addItem, hasItem } = useCart();
  const { showToast } = useToast();
  const { runCheckout } = useStoreCheckout();

  const [selectedTier, setSelectedTier] = useState<LicenseTier>(defaultLicense);
  const [isQuickBuyOpen, setIsQuickBuyOpen] = useState(false);

  const saved = Boolean(user) && isWishlisted(itemId);
  const inCart = Boolean(user) && hasItem(itemId);
  const formattedPrice = formatProductPrice(pricing, "personal");
  const isFreeItem = formattedPrice === "Free";

  // [CONFIG]: Buy Now price trigger — enforces buyer login before unlocking free items or opening QuickBuyModal.
  const handlePriceBuyNow = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (
      !requireAuth(
        isFreeItem
          ? "Sign in to unlock free packs in your downloads"
          : "Sign in to purchase and save licenses to your account"
      )
    ) {
      return;
    }

    // [CONFIG]: Free-item unlock via backend order API + auto-download in /library?unlocked=1
    if (isFreeItem) {
      await runCheckout({
        items: [
          {
            itemId,
            itemType,
            slug,
            title,
            thumbnailUrl,
            licenseTier: "personal",
            unitPriceUsd: 0,
            unitPriceInr: 0,
          },
        ],
      });
      return;
    }

    setSelectedTier(defaultLicense);
    setIsQuickBuyOpen(true);
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!requireAuth("Sign in to add items to your cart")) return;
    addItem({
      itemId,
      itemType,
      slug,
      title,
      thumbnailUrl,
      licenseTier: defaultLicense,
      unitPriceUsd: pricing.usd,
      unitPriceInr: pricing.inr,
    });
    showToast(`Added "${title}" to cart`);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!requireAuth("Sign in to save items to your wishlist")) return;
    toggleWishlist(itemId);
    showToast(
      saved ? "Removed from Wishlist" : "Saved to Wishlist",
      saved ? "info" : "success"
    );
  };

  return (
    <article
      className={cn(
        "editorial-card editorial-card-interactive group flex flex-col rounded-2xl p-3",
        highlightCard && "border-accent-warm/30"
      )}
    >
      {/* Preview Frame */}
      <Link
        href={href}
        className="skeleton-shimmer relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)]"
      >
        <Image
          src={thumbnailUrl}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />

        {/* Top-left Creative Category / Bundle Tag */}
        <div className="absolute left-2.5 top-2.5">
          <ProductTagBadge
            label={badge}
            variant={tagVariant}
            isBestseller={isBestseller}
          />
        </div>

        {/* Top-right Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className={cn(
            "apple-press absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md cursor-pointer",
            saved
              ? "bg-white text-rose-600 border-white scale-105 shadow-sm"
              : "bg-black/45 text-white border-white/20 hover:bg-black/70"
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", saved && "fill-current")} />
        </button>

        {/* Bottom-right Add to Cart Button (matching Wishlist button style) */}
        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={inCart ? `${title} is in cart` : `Add ${title} to cart`}
          title={inCart ? "In Cart" : "Add to Cart"}
          className={cn(
            "apple-press absolute bottom-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md cursor-pointer",
            inCart
              ? "bg-white text-[#161615] border-white scale-105 shadow-sm"
              : "bg-black/45 text-white border-white/20 hover:bg-black/70"
          )}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
        </button>
      </Link>

      {/* Card Footer */}
      <div className="mt-3 flex items-start justify-between gap-2 px-1">
        <Link href={href} className="flex items-start gap-2.5 min-w-0 flex-1">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={subtitle}
              width={28}
              height={28}
              className="mt-0.5 rounded-full border border-[var(--border-subtle)] shrink-0"
            />
          ) : (
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent-warm/30 bg-accent-warm/15 text-accent-warm">
              <Layers className="h-3.5 w-3.5" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-text-primary leading-snug line-clamp-1 transition-colors group-hover:text-accent-warm">
              {title}
            </h3>
            <p className="mt-0.5 text-xs text-text-secondary truncate">
              {subtitle}
            </p>
            <p className="mt-0.5 text-[11px] text-text-muted">{metaText}</p>
          </div>
        </Link>

        {/* [CONFIG]: Card footer Buy Now / Get Free Now price pill trigger */}
        <button
          type="button"
          onClick={handlePriceBuyNow}
          aria-label={
            isFreeItem
              ? `Get ${title} for free now`
              : `Buy ${title} now for ${formattedPrice}`
          }
          title={isFreeItem ? "Get Free Now" : "Buy Now"}
          className={cn(
            "apple-press shrink-0 rounded-full border px-3.5 py-1 font-mono text-sm sm:text-base font-bold tracking-tight shadow-sm cursor-pointer transition-colors",
            isFreeItem
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:border-emerald-300 hover:bg-emerald-500/25"
              : "border-accent-warm/45 bg-accent-warm/15 text-accent-warm hover:border-accent-warm hover:bg-accent-warm hover:text-[#161615]"
          )}
        >
          {formattedPrice}
        </button>
      </div>

      <QuickBuyModal
        isOpen={isQuickBuyOpen}
        onClose={() => setIsQuickBuyOpen(false)}
        itemId={itemId}
        itemType={itemType}
        slug={slug}
        title={title}
        thumbnailUrl={thumbnailUrl}
        pricing={pricing}
        selectedTier={selectedTier}
        onSelectTier={setSelectedTier}
      />
    </article>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <CatalogCardShell
      itemId={product.id}
      itemType="product"
      slug={product.slug}
      href={`/products/${product.slug}`}
      title={product.title}
      subtitle={product.creator.name}
      metaText={`${product.stats.buyersCount}+ buyers · ${product.specs.updatedAt}`}
      thumbnailUrl={product.previewMedia.thumbnailUrl}
      badge={product.badge}
      tagVariant={resolveTagVariant(product.category, product.isFree, false)}
      isBestseller={product.isBestseller}
      avatarUrl={product.creator.avatarUrl}
      pricing={product.pricing}
      defaultLicense="personal"
    />
  );
}

export function BundleGridCard({ bundle }: { bundle: Bundle }) {
  return (
    <CatalogCardShell
      itemId={bundle.id}
      itemType="bundle"
      slug={bundle.slug}
      href={`/bundles/${bundle.slug}`}
      title={bundle.title}
      subtitle={bundle.totalAssetsLabel}
      metaText={`Unified Commercial License · ${(bundle.includedItems ?? []).length} Packs`}
      thumbnailUrl={bundle.coverImageUrl}
      badge={`BUNDLE · ${bundle.savingsBadge}`}
      tagVariant="bundle"
      highlightCard
      pricing={bundle.pricing}
      defaultLicense="commercial"
    />
  );
}
