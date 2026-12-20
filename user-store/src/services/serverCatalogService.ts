/**
 * ============================================================================
 * FILE: src/services/serverCatalogService.ts
 * PURPOSE: Server-only cached catalog loaders using Next.js `"use cache"` and
 *          `cacheLife("minutes")` for `/` , `/explore`, `/products/[slug]`, and
 *          `/bundles/[slug]`. Kept strictly separate from client-safe helpers
 *          in `src/services/catalogService.ts`.
 * ============================================================================
 */
"use cache";

import { cacheLife } from "next/cache";
import { MOCK_BUNDLES } from "@/data/mockBundles";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import type { Bundle, Product } from "@/types/store";

const BACKEND_ORIGIN = (
  process.env.BACKEND_URL || "http://127.0.0.1:4000"
).replace(/\/+$/, "");

async function fetchBackendJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BACKEND_ORIGIN}${path}`);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchProductsFromDb(): Promise<Product[]> {
  cacheLife("minutes");
  const data = await fetchBackendJson<{ products?: Product[] }>(
    "/catalog/products"
  );
  if (data?.products && data.products.length > 0) {
    return data.products;
  }
  return MOCK_PRODUCTS;
}

export async function fetchProductBySlugFromDb(
  slug: string
): Promise<Product | undefined> {
  cacheLife("minutes");
  const safeSlug = encodeURIComponent(slug);
  const data = await fetchBackendJson<{ product?: Product }>(
    `/catalog/products/${safeSlug}`
  );
  if (data?.product) {
    return data.product;
  }
  return MOCK_PRODUCTS.find((p) => p.slug === slug);
}

export async function fetchBundlesFromDb(): Promise<Bundle[]> {
  cacheLife("minutes");
  const data = await fetchBackendJson<{ bundles?: Bundle[] }>(
    "/catalog/bundles"
  );
  if (data?.bundles && data.bundles.length > 0) {
    return data.bundles;
  }
  return MOCK_BUNDLES;
}

export async function fetchBundleBySlugFromDb(
  slug: string
): Promise<Bundle | undefined> {
  cacheLife("minutes");
  const safeSlug = encodeURIComponent(slug);
  const data = await fetchBackendJson<{ bundle?: Bundle }>(
    `/catalog/bundles/${safeSlug}`
  );
  if (data?.bundle) {
    return data.bundle;
  }
  return MOCK_BUNDLES.find((b) => b.slug === slug);
}
