/**
 * ============================================================================
 * FILE: src/components/storefront/ExploreCatalogClient.tsx
 * PURPOSE: Client shell for the `/explore` catalog route, combining URL-driven
 *          category filtering, tool/price/sort toolbar controls, mixed
 *          bundle + product grids, and client-side pagination.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing pagination page size (`ITEMS_PER_PAGE`), grid column breakpoints,
 *   or empty-filter fallback state
 * - Adjusting how URL `?category=` params map to catalog views
 *
 * DO NOT MODIFY HERE FOR:
 * - Filter/sort algorithms (see src/lib/searchFilter.ts)
 * - Filter/sort dropdown UI options (see src/components/layout/CatalogToolbar.tsx)
 * - Pagination controls UI (see src/components/layout/PaginationControls.tsx)
 * ============================================================================
 */

"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CatalogToolbar,
  type PriceFilter,
  type SortOption,
  type ToolFilter,
} from "@/components/layout/CatalogToolbar";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { FloatingBottomDock } from "@/components/layout/FloatingBottomDock";
import { PaginationControls } from "@/components/layout/PaginationControls";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import {
  BundleGridCard,
  ProductCard,
} from "@/components/storefront/ProductCard";
import { useCurrency } from "@/context/CurrencyContext";
import { useSpotlight } from "@/context/SpotlightContext";
import {
  filterProductsByQueryAndCategory,
  getCatalogTitle,
  matchesPriceFilter,
  matchesPricingFilter,
  matchesToolFilter,
  parseCatalogFilterParam,
  sortCatalogEntries,
  type CatalogGridEntry,
} from "@/lib/searchFilter";
import type { Bundle, CatalogFilter, Product } from "@/types/store";

// [CONFIG]: Number of cards (bundles + products) displayed per page on /explore.
const ITEMS_PER_PAGE = 9;

const VALID_TOOLS = new Set<ToolFilter>([
  "all",
  "3d",
  "figma",
  "nextjs",
  "canva",
  "ai",
]);
const VALID_PRICES = new Set<PriceFilter>(["all", "free", "budget", "premium"]);
const VALID_SORTS = new Set<SortOption>([
  "featured",
  "bestselling",
  "price-asc",
  "price-desc",
]);

interface ExploreCatalogClientProps {
  products: Product[];
  bundles: Bundle[];
}

export function ExploreCatalogClient({
  products,
  bundles,
}: ExploreCatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currency } = useCurrency();
  const { openSpotlight } = useSpotlight();

  // [CONFIG]: Catalog filters, sort, and page stay synced with URL query params for back/forward and sharing.
  const activeFilter = parseCatalogFilterParam(searchParams.get("category"));
  const rawTool = searchParams.get("tool") as ToolFilter | null;
  const toolFilter: ToolFilter =
    rawTool && VALID_TOOLS.has(rawTool) ? rawTool : "all";
  const rawPrice = searchParams.get("price") as PriceFilter | null;
  const priceFilter: PriceFilter =
    rawPrice && VALID_PRICES.has(rawPrice) ? rawPrice : "all";
  const rawSort = searchParams.get("sort") as SortOption | null;
  const sortBy: SortOption =
    rawSort && VALID_SORTS.has(rawSort) ? rawSort : "featured";
  const parsedPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const gridEntries = useMemo<CatalogGridEntry[]>(() => {
    const productEntries: CatalogGridEntry[] =
      activeFilter === "bundles"
        ? []
        : filterProductsByQueryAndCategory(products, activeFilter, "")
            .filter(
              (p) =>
                matchesToolFilter(p, toolFilter) &&
                matchesPriceFilter(p, priceFilter, currency)
            )
            .map((product) => ({ kind: "product", product }));

    const includeBundles =
      (activeFilter === "all" || activeFilter === "bundles") &&
      toolFilter === "all";

    const bundleEntries: CatalogGridEntry[] = includeBundles
      ? bundles
          .filter((b) =>
            matchesPricingFilter(b.pricing, false, priceFilter, currency)
          )
          .map((bundle) => ({ kind: "bundle", bundle }))
      : [];

    const combined =
      activeFilter === "bundles"
        ? bundleEntries
        : [...bundleEntries, ...productEntries];

    return sortCatalogEntries(combined, sortBy, currency);
  }, [products, bundles, activeFilter, toolFilter, priceFilter, sortBy, currency]);

  const totalPages = Math.max(1, Math.ceil(gridEntries.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedEntries = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return gridEntries.slice(start, start + ITEMS_PER_PAGE);
  }, [gridEntries, safePage]);

  const updateExploreParams = (
    updates: Partial<
      Record<"category" | "tool" | "price" | "sort" | "page", string | null>
    >,
    usePush = false
  ) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (
        !val ||
        val === "all" ||
        (key === "sort" && val === "featured") ||
        (key === "page" && val === "1")
      ) {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    }
    const qs = next.toString();
    const target = qs ? `/explore?${qs}` : "/explore";
    if (usePush) {
      router.push(target);
    } else {
      router.replace(target, { scroll: false });
    }
  };

  const handleCategorySelect = (filter: CatalogFilter) => {
    updateExploreParams({ category: filter, page: "1" }, true);
  };

  const handleToolChange = (tool: ToolFilter) => {
    updateExploreParams({ tool, page: "1" });
  };

  const handlePriceChange = (price: PriceFilter) => {
    updateExploreParams({ price, page: "1" });
  };

  const handleSortChange = (sort: SortOption) => {
    updateExploreParams({ sort, page: "1" });
  };

  const handlePageChange = (nextPage: number) => {
    updateExploreParams({ page: String(nextPage) }, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const subtitle =
    activeFilter === "bundles"
      ? `${gridEntries.length} curated bundles available`
      : `${gridEntries.length} digital assets & bundles available`;

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col">
      <StoreNavbar
        activeFilter={activeFilter}
        onSelectCategory={handleCategorySelect}
      />

      <main className="flex-1 mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
        <CatalogToolbar
          title={getCatalogTitle(activeFilter)}
          subtitle={subtitle}
          toolFilter={toolFilter}
          onSelectTool={handleToolChange}
          priceFilter={priceFilter}
          onSelectPrice={handlePriceChange}
          sortBy={sortBy}
          onSelectSort={handleSortChange}
          showFilterAndSort
        />

        {paginatedEntries.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedEntries.map((entry) =>
                entry.kind === "bundle" ? (
                  <BundleGridCard key={entry.bundle.id} bundle={entry.bundle} />
                ) : (
                  <ProductCard key={entry.product.id} product={entry.product} />
                )
              )}
            </div>

            <PaginationControls
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={gridEntries.length}
              pageSize={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
            />
          </>
        ) : (
          <div className="editorial-card rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm font-medium text-text-primary">
              No digital assets match your current filters.
            </p>
            <button
              type="button"
              onClick={() =>
                updateExploreParams({
                  tool: null,
                  price: null,
                  sort: null,
                  page: null,
                })
              }
              className="apple-press inline-flex items-center rounded-full bg-[var(--bg-pill-active)] px-4 py-2 text-xs font-semibold text-[var(--text-inverse)] cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        )}
      </main>

      <EditorialFooter />
      <FloatingBottomDock onFocusSearch={openSpotlight} />
      <CartDrawer />
    </div>
  );
}
