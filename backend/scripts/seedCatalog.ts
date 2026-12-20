/**
 * ============================================================================
 * FILE: backend/src/scripts/seedCatalog.ts
 * PURPOSE: CLI seed script populating `public.catalog_items` with complete
 *          Product and Bundle metadata from `user-store/src/data/`.
 *          Run via: `npm --prefix backend run seed:catalog`
 * ============================================================================
 */
import { isSupabaseConfigured, loadBackendEnv } from "../src/config/env.js";
import { createSupabaseServiceClient } from "../src/lib/supabaseAdmin.js";
import { MOCK_BUNDLES } from "../../user-store/src/data/mockBundles.js";
import { MOCK_PRODUCTS } from "../../user-store/src/data/mockProducts.js";

async function runSeed() {
  const env = loadBackendEnv();
  if (!isSupabaseConfigured(env)) {
    throw new Error(
      "Cannot seed catalog: configure SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in backend/.env first."
    );
  }

  const admin = createSupabaseServiceClient(env);

  const productRows = MOCK_PRODUCTS.map((p, idx) => ({
    id: p.id,
    item_type: "product",
    slug: p.slug,
    title: p.title,
    category: p.category,
    badge: p.badge,
    tagline: p.tagline,
    is_featured: Boolean(p.isFeatured),
    is_bestseller: Boolean(p.isBestseller),
    is_free: Boolean(p.isFree),
    price_usd: p.pricing.usd,
    price_inr: p.pricing.inr,
    commercial_multiplier: p.pricing.commercialMultiplier,
    studio_multiplier: p.pricing.studioMultiplier ?? 3,
    compare_at_usd: p.pricing.compareAtUsd ?? null,
    compare_at_inr: p.pricing.compareAtInr ?? null,
    file_count_and_size: p.specs.fileCountAndSize,
    creator: p.creator,
    specs: p.specs,
    stats: p.stats,
    preview_media: p.previewMedia,
    summary_30_sec: p.summary30Sec,
    whats_included: p.whatsIncluded,
    file_tree: p.fileTree,
    editorial_guide: p.editorialGuide,
    sections: p.sections,
    bundle_meta: {},
    is_active: true,
    sort_order: idx + 1,
    updated_at: new Date().toISOString(),
  }));

  const bundleRows = MOCK_BUNDLES.map((b, idx) => ({
    id: b.id,
    item_type: "bundle",
    slug: b.slug,
    title: b.title,
    category: null,
    badge: b.savingsBadge,
    tagline: b.subtitle,
    is_featured: false,
    is_bestseller: true,
    is_free: false,
    price_usd: b.pricing.usd,
    price_inr: b.pricing.inr,
    commercial_multiplier: b.pricing.commercialMultiplier,
    studio_multiplier: b.pricing.studioMultiplier ?? 3,
    compare_at_usd: b.pricing.compareAtUsd ?? null,
    compare_at_inr: b.pricing.compareAtInr ?? null,
    file_count_and_size: b.totalAssetsLabel,
    bundle_meta: {
      subtitle: b.subtitle,
      coverImageUrl: b.coverImageUrl,
      totalAssetsLabel: b.totalAssetsLabel,
      savingsBadge: b.savingsBadge,
      includedItems: b.includedItems,
    },
    is_active: true,
    sort_order: idx + 1,
    updated_at: new Date().toISOString(),
  }));

  const { error: prodErr } = await admin
    .from("catalog_items")
    .upsert(productRows, { onConflict: "id" });

  if (prodErr) {
    throw new Error(`Product catalog seed failed: ${prodErr.message}`);
  }

  const { error: bundleErr } = await admin
    .from("catalog_items")
    .upsert(bundleRows, { onConflict: "id" });

  if (bundleErr) {
    throw new Error(`Bundle catalog seed failed: ${bundleErr.message}`);
  }

  console.log(
    `[seedCatalog] Upserted ${productRows.length} products and ${bundleRows.length} bundles into PostgreSQL.`
  );
}

runSeed().catch((err) => {
  console.error(err);
  process.exit(1);
});
