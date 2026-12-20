/**
 * ============================================================================
 * FILE: src/app/page.tsx
 * PURPOSE: Server entry point for the storefront home route (`/`), streaming
 *          PostgreSQL catalog products and bundles (with local fallback) to
 *          StorefrontHomeClient inside a Suspense skeleton boundary.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing how initial products/bundles are loaded on the home page
 *
 * DO NOT MODIFY HERE FOR:
 * - Home hero, filter pills, or storefront grid UI — edit src/components/storefront/StorefrontHomeClient.tsx
 * - Product or bundle catalog entries — edit PostgreSQL `catalog_items` or src/services/catalogService.ts
 * ============================================================================
 */
import { Suspense } from "react";
import { StorefrontHomeClient } from "@/components/storefront/StorefrontHomeClient";
import { StorefrontSkeleton } from "@/components/ui/PageSkeletons";
import {
  fetchBundlesFromDb,
  fetchProductsFromDb,
} from "@/services/serverCatalogService";

async function HomeCatalogLoader() {
  const [products, bundles] = await Promise.all([
    fetchProductsFromDb(),
    fetchBundlesFromDb(),
  ]);

  return <StorefrontHomeClient products={products} bundles={bundles} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<StorefrontSkeleton />}>
      <HomeCatalogLoader />
    </Suspense>
  );
}
