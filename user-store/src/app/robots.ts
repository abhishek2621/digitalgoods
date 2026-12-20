/**
 * ============================================================================
 * FILE: src/app/robots.ts
 * PURPOSE: Generates `/robots.txt` directives and links search crawlers to `/sitemap.xml`.
 *
 * MODIFY THIS FILE WHEN:
 * - Restricting specific routes from search engine indexing
 *
 * DO NOT MODIFY HERE FOR:
 * - Store domain configuration — edit BRAND_CONFIG.domain in src/config/brand.ts
 * ============================================================================
 */
import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/config/brand";

// [CONFIG]: Search crawler allow/disallow rules and sitemap URL
export default function robots(): MetadataRoute.Robots {
  const baseUrl = `https://${BRAND_CONFIG.domain}`;
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/checkout", "/library", "/account"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
