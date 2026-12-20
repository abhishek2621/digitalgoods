/**
 * ============================================================================
 * FILE: src/components/storefront/RecentlyViewedStrip.tsx
 * PURPOSE: Compact horizontal strip on the homepage showing up to 3 recently
 *          viewed products pulled from LibraryContext, hidden when empty.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the max number of recently viewed cards shown (`slice(0, 3)`)
 * - Adjusting compact card layout or pricing display
 *
 * DO NOT MODIFY HERE FOR:
 * - Recording or persisting recently viewed slugs (see src/context/LibraryContext.tsx)
 * - Full product card grid styling (see src/components/storefront/ProductCard.tsx)
 * ============================================================================
 */

"use client";

import Image from "next/image";
import Link from "next/link";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import type { Product } from "@/types/store";

interface RecentlyViewedStripProps {
  allProducts: Product[];
}

export function RecentlyViewedStrip({ allProducts }: RecentlyViewedStripProps) {
  const { recentSlugs } = useLibrary();
  const { formatProductPrice } = useCurrency();

  // [CONFIG]: Maximum number of recently viewed product cards rendered in the homepage strip.
  const recentProducts = recentSlugs
    .map((slug) => allProducts.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 3);

  if (recentProducts.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-7 sm:pt-8">
      <h2 className="text-sm font-semibold text-text-primary mb-3">
        Recently Viewed
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {recentProducts.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="editorial-card editorial-card-interactive group flex items-center gap-3 rounded-xl p-2.5"
          >
            <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
              <Image
                src={product.previewMedia.thumbnailUrl}
                alt={product.title}
                fill
                className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-text-primary truncate">
                {product.title}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted truncate">
                {product.creator.name} ·{" "}
                <span className="font-mono text-xs sm:text-sm font-semibold text-accent-warm">
                  {formatProductPrice(product.pricing)}
                </span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
