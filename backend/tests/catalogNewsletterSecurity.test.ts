/**
 * ============================================================================
 * FILE: backend/tests/catalogNewsletterSecurity.test.ts
 * PURPOSE: Automated verification for DB row mapping, catalog query validation,
 *          admin catalog write guards, and newsletter CSRF + email validation.
 * ============================================================================
 */
import { describe, expect, it } from "vitest";
import { createBackendApp } from "../src/app.js";
import { loadBackendEnv } from "../src/config/env.js";
import {
  mapDbRowToBundle,
  mapDbRowToProduct,
  type DbCatalogRow,
} from "../src/lib/catalogMapper.js";

const TEST_ENV = loadBackendEnv({
  NODE_ENV: "test",
  PORT: "4000",
  FRONTEND_ORIGIN: "http://localhost:3000",
  AUTH_COOKIE_SECRET: "test-secret-key-at-least-32-characters-long-0001",
});

describe("Catalog DB mapper & filter safety", () => {
  it("maps PostgreSQL product and bundle rows to storefront shapes cleanly", () => {
    const productRow: DbCatalogRow = {
      id: "prod-aether-vrm",
      item_type: "product",
      slug: "aether-cyber-vrm-avatar-studio",
      title: "Aether Cyber VRM Avatar Studio",
      category: "digital-avatars",
      badge: "3D / VRM",
      tagline: "Production VRM rig",
      is_featured: true,
      is_bestseller: true,
      is_free: false,
      price_usd: "39.00",
      price_inr: "3299.00",
      commercial_multiplier: "1.80",
      studio_multiplier: "2.80",
      compare_at_usd: null,
      compare_at_inr: null,
      file_count_and_size: "48 Files · 1.24 GB",
      creator: { name: "Aria Vance", avatarUrl: "/a.svg", verified: true },
      specs: { licenseSummary: "Personal & Commercial" },
      stats: { buyersCount: 340, rating: 4.9, reviewsCount: 64 },
      preview_media: { thumbnailUrl: "/thumb.svg", galleryUrls: ["/thumb.svg"] },
      summary_30_sec: ["Summary line"],
      whats_included: ["VRM model"],
      file_tree: [],
      editorial_guide: {},
      sections: [],
      bundle_meta: null,
    };

    const product = mapDbRowToProduct(productRow);
    expect(product.pricing.usd).toBe(39);
    expect(product.pricing.inr).toBe(3299);
    expect(product.pricing.commercialMultiplier).toBe(1.8);
    expect(product.isFeatured).toBe(true);
    expect(product.editorialGuide.readTimeLabel).toBeTruthy();
    expect(product.editorialGuide.whyItMattersHeading).toBeTruthy();
    expect(Array.isArray(product.editorialGuide.whyItMattersBody)).toBe(true);
    expect(product.editorialGuide.whyItMattersBody.length).toBeGreaterThan(0);
    expect(Array.isArray(product.editorialGuide.useCases)).toBe(true);
    expect(Array.isArray(product.editorialGuide.setupSteps)).toBe(true);
    expect(product.editorialGuide.setupSteps.length).toBeGreaterThan(0);

    const legacyGuideProduct = mapDbRowToProduct({
      ...productRow,
      preview_media: null,
      creator: null,
      editorial_guide: {
        readTimeMinutes: 5,
        overview: "Legacy overview copy",
        useCases: ["VTubing"],
      },
    });
    expect(legacyGuideProduct.previewMedia.thumbnailUrl).toBe(
      "/images/hero/featured-drop.svg"
    );
    expect(legacyGuideProduct.creator.avatarUrl).toBe(
      "/images/creators/creator-aria.svg"
    );
    expect(legacyGuideProduct.editorialGuide.readTimeLabel).toBe(
      "5 min read · Setup Guide"
    );
    expect(legacyGuideProduct.editorialGuide.whyItMattersBody).toEqual([
      "Legacy overview copy",
    ]);
    expect(legacyGuideProduct.editorialGuide.useCases).toEqual(["VTubing"]);

    const bundleRow: DbCatalogRow = {
      ...productRow,
      id: "bundle-avatar-studio",
      item_type: "bundle",
      slug: "ai-creator-avatar-studio-bundle",
      title: "AI Creator Avatar Studio",
      price_usd: "74.00",
      price_inr: "6299.00",
      compare_at_usd: "124.00",
      compare_at_inr: "10496.00",
      bundle_meta: {
        subtitle: "Complete 4-pack studio",
        coverImageUrl: "/cover.svg",
        totalAssetsLabel: "4 packs · 200+ assets",
        savingsBadge: "Save 42%",
        includedItems: [],
      },
    };

    const bundle = mapDbRowToBundle(bundleRow);
    expect(bundle.pricing.compareAtUsd).toBe(124);
    expect(bundle.savingsBadge).toBe("Save 42%");
  });

  it("rejects invalid category query filters and invalid slugs", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const badCategory = await app.request(
      "/catalog/products?category=invalid_sql_attempt"
    );
    expect(badCategory.status).toBe(400);

    const badSlug = await app.request("/catalog/products/INVALID_SLUG!");
    expect(badSlug.status).toBe(400);
  });

  it("requires CSRF Origin and admin auth on /catalog/admin/upsert", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const csrfRes = await app.request("/catalog/admin/upsert", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    expect(csrfRes.status).toBe(403);

    const unauthRes = await app.request("/catalog/admin/upsert", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    expect(unauthRes.status).toBe(401);
  });
});

describe("Newsletter API security & validation", () => {
  it("blocks cross-origin newsletter submissions and validates email input", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const csrfBlocked = await app.request("/newsletter/subscribe", {
      method: "POST",
      headers: {
        Origin: "https://attacker.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "user@example.com" }),
    });
    expect(csrfBlocked.status).toBe(403);

    const badEmail = await app.request("/newsletter/subscribe", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "not-an-email" }),
    });
    expect(badEmail.status).toBe(400);

    const validReachDb = await app.request("/newsletter/subscribe", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "creator@kromavault.store" }),
    });
    expect(validReachDb.status).toBe(503);
  });

  it("rejects short/malformed unsubscribe tokens", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const badToken = await app.request("/newsletter/unsubscribe", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token: "123" }),
    });
    expect(badToken.status).toBe(400);
  });
});
