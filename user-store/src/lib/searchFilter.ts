/**
 * ============================================================================
 * FILE: src/lib/searchFilter.ts
 * PURPOSE: Pure catalog filtering, URL filter parsing, tool/price matching,
 *          and sorting utilities for products and bundles.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding new category labels, tool filter keyword rules, or sort comparators
 * - Updating URL-accepted filter slugs in VALID_CATALOG_FILTERS
 *
 * DO NOT MODIFY HERE FOR:
 * - Budget filter currency cutoff amount (see getBudgetThreshold in src/lib/formatPrice.ts)
 * - Toolbar dropdown UI options (see src/components/layout/CatalogToolbar.tsx)
 * ============================================================================
 */
import type {
  PriceFilter,
  SortOption,
  ToolFilter,
} from "@/components/layout/CatalogToolbar";
import {
  convertBaseAmount,
  getBudgetThreshold,
} from "@/lib/formatPrice";
import type {
  Bundle,
  CatalogFilter,
  CurrencyCode,
  Product,
  ProductPricing,
} from "@/types/store";

// [CONFIG]: Whitelisted URL `?filter=` values (must stay aligned with CatalogFilter in src/types/store.ts)
export const VALID_CATALOG_FILTERS: CatalogFilter[] = [
  "all",
  "bundles",
  "digital-avatars",
  "graphics-kits",
  "ui-templates",
  "ai-systems",
  "bestsellers",
  "freebies",
];

export function parseCatalogFilterParam(raw: string | null): CatalogFilter {
  if (raw && VALID_CATALOG_FILTERS.includes(raw as CatalogFilter)) {
    return raw as CatalogFilter;
  }
  return "all";
}

export function getCatalogTitle(filter: CatalogFilter): string {
  // [CONFIG]: Section heading copy displayed for each active catalog filter
  const labels: Record<CatalogFilter, string> = {
    all: "All Products",
    bundles: "Curated Mega-Bundles",
    "digital-avatars": "Digital Avatars & Personas",
    "graphics-kits": "Graphics & Brand Kits",
    "ui-templates": "UI Kits & Web Templates",
    "ai-systems": "AI & Prompt Systems",
    bestsellers: "Bestselling Digital Assets",
    freebies: "Free Starter Packs",
  };
  return labels[filter];
}

export function matchesToolFilter(product: Product, tool: ToolFilter): boolean {
  if (tool === "all") return true;
  const hay = [
    ...product.specs.fileFormats,
    product.specs.compatibility,
    product.badge,
  ]
    .join(" ")
    .toLowerCase();

  if (tool === "3d") {
    return (
      hay.includes("vrm") ||
      hay.includes("blend") ||
      hay.includes("fbx") ||
      hay.includes("glb") ||
      hay.includes("unity")
    );
  }
  if (tool === "figma") return hay.includes("fig");
  if (tool === "nextjs") {
    return (
      hay.includes("next") ||
      hay.includes("tsx") ||
      hay.includes("tailwind") ||
      hay.includes("framer")
    );
  }
  if (tool === "canva") return hay.includes("canva");
  if (tool === "ai") {
    return (
      hay.includes("notion") ||
      hay.includes("midjourney") ||
      hay.includes("flux") ||
      hay.includes("comfyui") ||
      hay.includes("json")
    );
  }
  return true;
}

export function matchesPricingFilter(
  pricing: ProductPricing,
  isFree: boolean | undefined,
  priceFilter: PriceFilter,
  currency: CurrencyCode
): boolean {
  if (priceFilter === "all") return true;
  const amount = convertBaseAmount(pricing.usd, pricing.inr, currency);
  const threshold = getBudgetThreshold(currency);

  if (priceFilter === "free") return Boolean(isFree) || amount === 0;
  if (priceFilter === "budget") return amount > 0 && amount < threshold;
  if (priceFilter === "premium") return amount >= threshold;
  return true;
}

export function matchesPriceFilter(
  product: Product,
  priceFilter: PriceFilter,
  currency: CurrencyCode
): boolean {
  return matchesPricingFilter(
    product.pricing,
    product.isFree,
    priceFilter,
    currency
  );
}

export type CatalogGridEntry =
  | { kind: "bundle"; bundle: Bundle }
  | { kind: "product"; product: Product };

export function sortCatalogEntries(
  entries: CatalogGridEntry[],
  sortBy: SortOption,
  currency: CurrencyCode
): CatalogGridEntry[] {
  const getPrice = (entry: CatalogGridEntry) => {
    const pricing =
      entry.kind === "bundle" ? entry.bundle.pricing : entry.product.pricing;
    return convertBaseAmount(pricing.usd, pricing.inr, currency);
  };
  const getPopularity = (entry: CatalogGridEntry) =>
    // [CONFIG]: Synthetic buyer-count weight used to rank bundles in "bestselling" sort
    entry.kind === "bundle" ? 260 : entry.product.stats.buyersCount;

  if (sortBy === "bestselling") {
    return [...entries].sort((a, b) => getPopularity(b) - getPopularity(a));
  }
  if (sortBy === "price-asc") {
    return [...entries].sort((a, b) => getPrice(a) - getPrice(b));
  }
  if (sortBy === "price-desc") {
    return [...entries].sort((a, b) => getPrice(b) - getPrice(a));
  }
  return entries;
}

export function sortCatalogProducts(
  products: Product[],
  sortBy: SortOption,
  currency: CurrencyCode
): Product[] {
  const getPrice = (p: Product) =>
    convertBaseAmount(p.pricing.usd, p.pricing.inr, currency);

  if (sortBy === "bestselling") {
    return [...products].sort(
      (a, b) => b.stats.buyersCount - a.stats.buyersCount
    );
  }
  if (sortBy === "price-asc") {
    return [...products].sort((a, b) => getPrice(a) - getPrice(b));
  }
  if (sortBy === "price-desc") {
    return [...products].sort((a, b) => getPrice(b) - getPrice(a));
  }
  return products;
}

/**
 * Filters products by active category pill and search query across title, tagline, badge, and formats.
 */
export function filterProductsByQueryAndCategory(
  products: Product[],
  filter: CatalogFilter,
  searchQuery: string
): Product[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return products.filter((product) => {
    if (filter === "bestsellers" && !product.isBestseller) return false;
    if (filter === "freebies" && !product.isFree) return false;
    if (
      filter !== "all" &&
      filter !== "bundles" &&
      filter !== "bestsellers" &&
      filter !== "freebies" &&
      product.category !== filter
    ) {
      return false;
    }

    if (!normalizedQuery) return true;

    const searchableText = [
      product.title,
      product.tagline,
      product.badge,
      product.category,
      product.creator.name,
      ...product.specs.fileFormats,
    ]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(normalizedQuery);
  });
}
