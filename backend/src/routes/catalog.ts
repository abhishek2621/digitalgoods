/**
 * ============================================================================
 * FILE: backend/src/routes/catalog.ts
 * PURPOSE: PostgreSQL catalog endpoints serving active digital products and
 *          curated bundles, plus an admin-only upsert endpoint for the future
 *          Admin Portal.
 * ============================================================================
 */
import { Hono } from "hono";
import { z } from "zod";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import {
  mapDbRowToBundle,
  mapDbRowToProduct,
  type DbCatalogRow,
} from "../lib/catalogMapper.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import {
  getHashedClientIp,
  requireAdminSession,
} from "../middleware/security.js";

const CategoryParamSchema = z.enum([
  "digital-avatars",
  "graphics-kits",
  "ui-templates",
  "ai-systems",
]);

const SlugParamSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]+$/, "Invalid catalog slug format.");

const AdminUpsertCatalogSchema = z.object({
  id: z.string().trim().min(2).max(80),
  itemType: z.enum(["product", "bundle"]),
  slug: SlugParamSchema,
  title: z.string().trim().min(2).max(160),
  category: CategoryParamSchema.nullable().optional(),
  badge: z.string().trim().max(40).default(""),
  tagline: z.string().trim().max(400).default(""),
  priceUsd: z.number().min(0).max(100000),
  priceInr: z.number().min(0).max(10000000),
  commercialMultiplier: z.number().min(1).max(20).default(1.8),
  fileCountAndSize: z.string().trim().max(120).default("Verified Release Archive"),
  isFree: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isActive: z.boolean().default(true),
  specs: z.record(z.string(), z.unknown()).optional(),
  previewMedia: z.record(z.string(), z.unknown()).optional(),
  summary30Sec: z.array(z.string()).optional(),
  whatsIncluded: z.array(z.string()).optional(),
  fileTree: z.array(z.record(z.string(), z.unknown())).optional(),
  editorialGuide: z.record(z.string(), z.unknown()).optional(),
  sections: z.array(z.record(z.string(), z.unknown())).optional(),
  bundleMeta: z.record(z.string(), z.unknown()).optional(),
});

const CATALOG_SELECT_FIELDS =
  "id, item_type, slug, title, category, badge, tagline, is_featured, is_bestseller, is_free, price_usd, price_inr, commercial_multiplier, studio_multiplier, compare_at_usd, compare_at_inr, file_count_and_size, creator, specs, stats, preview_media, summary_30_sec, whats_included, file_tree, editorial_guide, sections, bundle_meta";

export function createCatalogRoutes(env: BackendEnv) {
  const router = new Hono();

  router.get("/products", async (c) => {
    const rawCategory = c.req.query("category")?.trim();
    const rawSearch = c.req.query("search")?.trim().toLowerCase() ?? "";
    const bestsellerOnly = c.req.query("bestseller") === "true";
    const freeOnly = c.req.query("free") === "true";

    if (rawCategory) {
      const catCheck = CategoryParamSchema.safeParse(rawCategory);
      if (!catCheck.success) {
        return c.json({ error: "Invalid category filter." }, 400);
      }
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Catalog database is not configured in backend/.env yet.",
          code: "CATALOG_DB_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    let query = admin
      .from("catalog_items")
      .select(CATALOG_SELECT_FIELDS)
      .eq("item_type", "product")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (rawCategory) {
      query = query.eq("category", rawCategory);
    }
    if (bestsellerOnly) {
      query = query.eq("is_bestseller", true);
    }
    if (freeOnly) {
      query = query.eq("is_free", true);
    }

    const { data, error } = await query;
    if (error || !data) {
      return c.json({ error: "Unable to load products from database." }, 500);
    }

    let products = (data as DbCatalogRow[]).map(mapDbRowToProduct);
    if (rawSearch) {
      products = products.filter(
        (p) =>
          p.title.toLowerCase().includes(rawSearch) ||
          p.tagline.toLowerCase().includes(rawSearch) ||
          p.badge.toLowerCase().includes(rawSearch)
      );
    }

    c.header(
      "Cache-Control",
      "public, max-age=30, stale-while-revalidate=120"
    );
    return c.json({ products });
  });

  router.get("/products/:slug", async (c) => {
    const slugCheck = SlugParamSchema.safeParse(c.req.param("slug"));
    if (!slugCheck.success) {
      return c.json({ error: "Invalid product slug." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Catalog database is not configured in backend/.env yet.",
          code: "CATALOG_DB_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("catalog_items")
      .select(CATALOG_SELECT_FIELDS)
      .eq("item_type", "product")
      .eq("slug", slugCheck.data)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      return c.json({ error: "Database lookup failed." }, 500);
    }
    if (!data) {
      return c.json({ error: "Product not found." }, 404);
    }

    c.header(
      "Cache-Control",
      "public, max-age=30, stale-while-revalidate=120"
    );
    return c.json({ product: mapDbRowToProduct(data as DbCatalogRow) });
  });

  router.get("/bundles", async (c) => {
    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Catalog database is not configured in backend/.env yet.",
          code: "CATALOG_DB_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("catalog_items")
      .select(CATALOG_SELECT_FIELDS)
      .eq("item_type", "bundle")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data) {
      return c.json({ error: "Unable to load bundles from database." }, 500);
    }

    c.header(
      "Cache-Control",
      "public, max-age=30, stale-while-revalidate=120"
    );
    return c.json({
      bundles: (data as DbCatalogRow[]).map(mapDbRowToBundle),
    });
  });

  router.get("/bundles/:slug", async (c) => {
    const slugCheck = SlugParamSchema.safeParse(c.req.param("slug"));
    if (!slugCheck.success) {
      return c.json({ error: "Invalid bundle slug." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Catalog database is not configured in backend/.env yet.",
          code: "CATALOG_DB_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("catalog_items")
      .select(CATALOG_SELECT_FIELDS)
      .eq("item_type", "bundle")
      .eq("slug", slugCheck.data)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      return c.json({ error: "Database lookup failed." }, 500);
    }
    if (!data) {
      return c.json({ error: "Bundle not found." }, 404);
    }

    c.header(
      "Cache-Control",
      "public, max-age=30, stale-while-revalidate=120"
    );
    return c.json({ bundle: mapDbRowToBundle(data as DbCatalogRow) });
  });

  // Admin-only catalog management endpoint (for admin-portal/)
  router.post("/admin/upsert", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(
      c,
      env,
      "admin_catalog_denied"
    );
    if (denied || !user) return denied!;

    const rawBody = await c.req.json().catch(() => null);
    const parsed = AdminUpsertCatalogSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid catalog payload." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        { error: "Database not configured.", code: "CATALOG_DB_NOT_CONFIGURED" },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const p = parsed.data;

    let mergedBundleMeta = p.bundleMeta;
    if (p.bundleMeta) {
      const { data: existingRow } = await admin
        .from("catalog_items")
        .select("bundle_meta")
        .eq("id", p.id)
        .maybeSingle();
      const prevMeta =
        existingRow?.bundle_meta && typeof existingRow.bundle_meta === "object"
          ? (existingRow.bundle_meta as Record<string, unknown>)
          : {};
      mergedBundleMeta = { ...prevMeta, ...p.bundleMeta };
    }

    const { error } = await admin.from("catalog_items").upsert(
      {
        id: p.id,
        item_type: p.itemType,
        slug: p.slug,
        title: p.title,
        category: p.category ?? null,
        badge: p.badge,
        tagline: p.tagline,
        price_usd: p.priceUsd,
        price_inr: p.priceInr,
        commercial_multiplier: p.commercialMultiplier,
        file_count_and_size: p.fileCountAndSize,
        is_free: p.isFree,
        is_featured: p.isFeatured,
        is_bestseller: p.isBestseller,
        is_active: p.isActive,
        ...(p.specs ? { specs: p.specs } : {}),
        ...(p.previewMedia ? { preview_media: p.previewMedia } : {}),
        ...(p.summary30Sec ? { summary_30_sec: p.summary30Sec } : {}),
        ...(p.whatsIncluded ? { whats_included: p.whatsIncluded } : {}),
        ...(p.fileTree ? { file_tree: p.fileTree } : {}),
        ...(p.editorialGuide ? { editorial_guide: p.editorialGuide } : {}),
        ...(p.sections ? { sections: p.sections } : {}),
        ...(mergedBundleMeta ? { bundle_meta: mergedBundleMeta } : {}),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) {
      return c.json({ error: "Failed to save catalog item." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "admin_catalog_upserted",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({ ok: true, id: p.id });
  });

  return router;
}
