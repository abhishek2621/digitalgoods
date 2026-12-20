/**
 * ============================================================================
 * FILE: src/components/storefront/StorefrontHomeClient.tsx
 * PURPOSE: Main homepage client shell orchestrating the hero, recently viewed
 *          strip, curated bundle showcase cards, per-category 3-card product
 *          previews, newsletter signup, footer, dock, and cart drawer.
 *
 * MODIFY THIS FILE WHEN:
 * - Reordering homepage sections or changing `CATEGORY_SECTIONS` titles/order
 * - Adjusting how many products preview per category row on the homepage
 *
 * DO NOT MODIFY HERE FOR:
 * - Paginated `/explore` grid & `ITEMS_PER_PAGE = 9` (see src/components/storefront/ExploreCatalogClient.tsx)
 * - Hero discovery tiles & CTAs (see src/components/storefront/HeroShowcase.tsx)
 * - Bundle or product card internals (see BundleShowcaseCard.tsx and ProductCard.tsx)
 * ============================================================================
 */

"use client";

import Link from "next/link";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { FloatingBottomDock } from "@/components/layout/FloatingBottomDock";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { BundleShowcaseCard } from "@/components/storefront/BundleShowcaseCard";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { HeroShowcase } from "@/components/storefront/HeroShowcase";
import { NewsletterSection } from "@/components/storefront/NewsletterSection";
import { ProductCard } from "@/components/storefront/ProductCard";
import { RecentlyViewedStrip } from "@/components/storefront/RecentlyViewedStrip";
import { useSpotlight } from "@/context/SpotlightContext";
import type { Bundle, Product, ProductCategory } from "@/types/store";

interface StorefrontHomeClientProps {
  products: Product[];
  bundles: Bundle[];
}

// [CONFIG]: Homepage category showcase sections order and headings (each previews up to 3 products; full paginated catalog uses ITEMS_PER_PAGE = 9 in ExploreCatalogClient.tsx).
const CATEGORY_SECTIONS: {
  category: ProductCategory;
  title: string;
}[] = [
  { category: "digital-avatars", title: "Digital Avatars & Personas" },
  { category: "graphics-kits", title: "Graphics & Creator Brand Kits" },
  { category: "ui-templates", title: "UI Kits & Web Templates" },
  { category: "ai-systems", title: "AI Prompts & Operating Systems" },
];

export function StorefrontHomeClient({
  products,
  bundles,
}: StorefrontHomeClientProps) {
  const { openSpotlight } = useSpotlight();

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col">
      <StoreNavbar />

      <main className="flex-1 min-w-0">
        <HeroShowcase />

        <RecentlyViewedStrip allProducts={products} />

        {/* Roadmap-Style Curated Bundles Section */}
        <section
          id="bundles-section"
          className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-3">
              <h2 className="text-lg font-semibold text-text-primary">
                Curated Mega-Bundles
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                {bundles.length} BUNDLES
              </span>
            </div>
            <Link
              href="/explore?category=bundles"
              className="text-xs text-text-secondary hover:text-text-primary"
            >
              View All Bundles
            </Link>
          </div>

          <div className="space-y-4">
            {bundles.map((bundle) => (
              <BundleShowcaseCard key={bundle.id} bundle={bundle} />
            ))}
          </div>
        </section>

        {/* Category 3-Column Product Grids */}
        {CATEGORY_SECTIONS.map(({ category, title }) => {
          const items = products.filter((p) => p.category === category);
          if (items.length === 0) return null;

          return (
            <section
              key={category}
              className="mx-auto max-w-6xl px-4 sm:px-6 pt-12"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-lg font-semibold text-text-primary">
                    {title}
                  </h2>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                    {items.length} PRODUCTS
                  </span>
                </div>
                <Link
                  href={`/explore?category=${category}`}
                  className="text-xs text-text-secondary hover:text-text-primary"
                >
                  View All
                </Link>
              </div>

              {/* [CONFIG]: Homepage per-category product preview limit (3 cards); "View All" routes to paginated /explore */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.slice(0, 3).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          );
        })}

        <NewsletterSection />
      </main>

      <EditorialFooter />
      <FloatingBottomDock onFocusSearch={openSpotlight} />
      <CartDrawer />
    </div>
  );
}
