/**
 * ============================================================================
 * FILE: src/services/catalogService.ts
 * PURPOSE: Client-safe synchronous catalog accessors and filtering/related
 *          product helpers backed by local storefront datasets.
 *          For cached server-side DB catalog queries, see `serverCatalogService.ts`.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting client-side synchronous catalog lookups or related product matching
 *
 * DO NOT MODIFY HERE FOR:
 * - Server-side DB catalog fetching & `"use cache"` (see src/services/serverCatalogService.ts)
 * - Editing individual fallback mock products or bundles (see src/data/mockProducts.ts, mockBundles.ts)
 * ============================================================================
 */
import { MOCK_ACTIVITY_FEED } from "@/data/mockActivity";
import { MOCK_BUNDLES } from "@/data/mockBundles";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import { filterProductsByQueryAndCategory } from "@/lib/searchFilter";
import type {
  ActivityFeedItem,
  Bundle,
  CatalogFilter,
  Product,
} from "@/types/store";

// Synchronous accessors kept for static params & client components
export function getAllProducts(): Product[] {
  return MOCK_PRODUCTS;
}

export function getFeaturedProduct(): Product {
  return MOCK_PRODUCTS.find((p) => p.isFeatured) ?? MOCK_PRODUCTS[0];
}

export function getProductBySlug(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((p) => p.slug === slug);
}

export function getAllBundles(): Bundle[] {
  return MOCK_BUNDLES;
}

export function getBundleBySlug(slug: string): Bundle | undefined {
  return MOCK_BUNDLES.find((b) => b.slug === slug);
}

export function getActivityFeed(): ActivityFeedItem[] {
  return MOCK_ACTIVITY_FEED;
}

export function filterCatalogProducts(
  filter: CatalogFilter,
  query: string
): Product[] {
  return filterProductsByQueryAndCategory(MOCK_PRODUCTS, filter, query);
}

/**
 * Picks related digital products for "You Might Also Like" (same category
 * first, then top bestsellers/popular products), always excluding `current`.
 */
export function pickRelatedProducts(
  catalog: Product[],
  current: Product,
  limit = 3
): Product[] {
  const candidates = catalog.filter((item) => item.id !== current.id);
  const sameCategory = candidates
    .filter((item) => item.category === current.category)
    .sort((a, b) => b.stats.buyersCount - a.stats.buyersCount);
  const otherCategory = candidates
    .filter((item) => item.category !== current.category)
    .sort(
      (a, b) =>
        Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)) ||
        b.stats.buyersCount - a.stats.buyersCount
    );

  return [...sameCategory, ...otherCategory].slice(0, limit);
}
