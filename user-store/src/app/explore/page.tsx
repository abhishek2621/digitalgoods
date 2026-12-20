/**
 * ============================================================================
 * FILE: src/app/explore/page.tsx
 * PURPOSE: Server route (`/explore`) loading all products and bundles from
 *          PostgreSQL (with local fallback) and rendering ExploreCatalogClient
 *          inside a Suspense boundary for URL searchParams.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating the catalog loading fallback UI or server-side catalog fetch call
 *
 * DO NOT MODIFY HERE FOR:
 * - Search, category, sort, or tag filtering UI — edit src/components/storefront/ExploreCatalogClient.tsx
 * - Catalog product/bundle data — edit PostgreSQL `catalog_items` or src/services/catalogService.ts
 * ============================================================================
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreCatalogClient } from "@/components/storefront/ExploreCatalogClient";
import { CatalogPageSkeleton } from "@/components/ui/PageSkeletons";
import {
  fetchBundlesFromDb,
  fetchProductsFromDb,
} from "@/services/serverCatalogService";

export const metadata: Metadata = {
  title: "All Products & Curated Bundles",
  description:
    "Browse curated 3D avatars, graphics kits, Next.js & Figma UI templates, AI prompt systems, and value bundles with instant zip delivery.",
};

async function ExploreCatalogLoader() {
  const [products, bundles] = await Promise.all([
    fetchProductsFromDb(),
    fetchBundlesFromDb(),
  ]);

  return <ExploreCatalogClient products={products} bundles={bundles} />;
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <ExploreCatalogLoader />
    </Suspense>
  );
}
