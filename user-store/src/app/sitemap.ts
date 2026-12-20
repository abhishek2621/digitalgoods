/**
 * ============================================================================
 * FILE: src/app/sitemap.ts
 * PURPOSE: Generates dynamic `/sitemap.xml` listing storefront routes, legal
 *          pages, curated bundles, and all digital product URLs.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding new top-level public routes that should be indexed
 *
 * DO NOT MODIFY HERE FOR:
 * - Store domain — edit BRAND_CONFIG.domain in src/config/brand.ts
 * - Product/bundle slugs — edit src/data/ or src/services/catalogService.ts
 * ============================================================================
 */
import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/config/brand";
import { getAllBundles, getAllProducts } from "@/services/catalogService";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = `https://${BRAND_CONFIG.domain}`;
  const staticRoutes = [
    "",
    "/explore",
    "/wishlist",
    "/legal/license",
    "/legal/privacy",
    "/legal/terms",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const bundleRoutes = getAllBundles().map((bundle) => ({
    url: `${baseUrl}/bundles/${bundle.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const productRoutes = getAllProducts().map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  return [...staticRoutes, ...bundleRoutes, ...productRoutes];
}
