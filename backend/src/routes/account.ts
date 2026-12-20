/**
 * ============================================================================
 * FILE: backend/src/routes/account.ts
 * PURPOSE: Authenticated buyer DB sync endpoints for Wishlist (`user_wishlists`)
 *          and Shopping Cart (`user_cart_items`), protected by session auth
 *          and CSRF Origin verification.
 * ============================================================================
 */
import { Hono } from "hono";
import { z } from "zod";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { LicenseTierSchema } from "../lib/pricing.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import { resolveAuthenticatedUser } from "../middleware/security.js";

const ItemIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9_-]+$/);

const WishlistToggleSchema = z.object({
  itemId: ItemIdSchema,
});

const WishlistBulkSchema = z.object({
  itemIds: z.array(ItemIdSchema).max(100),
});

const CartItemSchema = z.object({
  itemId: ItemIdSchema,
  itemType: z.enum(["product", "bundle"]),
  slug: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(200),
  thumbnailUrl: z.string().trim().max(400).default(""),
  licenseTier: LicenseTierSchema,
  unitPriceUsd: z.number().min(0).max(100000),
  unitPriceInr: z.number().min(0).max(10000000),
});

interface CartRow {
  item_id: string;
  item_type: "product" | "bundle";
  slug: string;
  title: string;
  thumbnail_url: string;
  license_tier: "personal" | "commercial";
  unit_price_usd: number | string;
  unit_price_inr: number | string;
}

function mapCartRow(row: CartRow) {
  return {
    itemId: row.item_id,
    itemType: row.item_type,
    slug: row.slug,
    title: row.title,
    thumbnailUrl: row.thumbnail_url,
    licenseTier: row.license_tier,
    unitPriceUsd: Number(row.unit_price_usd),
    unitPriceInr: Number(row.unit_price_inr),
  };
}

export function createAccountRoutes(env: BackendEnv) {
  const router = new Hono();

  // --------------------------------------------------------------------------
  // 1. Synced Buyer Wishlist (`user_wishlists`)
  // --------------------------------------------------------------------------
  router.get("/wishlist", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, wishlistIds: [] });
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("user_wishlists")
      .select("item_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return c.json({ error: "Unable to load wishlist." }, 500);
    }

    return c.json({
      dbConfigured: true,
      wishlistIds: (data ?? []).map((r) => String(r.item_id)),
    });
  });

  router.post("/wishlist/toggle", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = WishlistToggleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid wishlist item ID." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false });
    }

    const admin = createSupabaseServiceClient(env);
    const itemId = parsed.data.itemId;

    const { data: existing } = await admin
      .from("user_wishlists")
      .select("item_id")
      .eq("user_id", user.id)
      .eq("item_id", itemId)
      .maybeSingle();

    let saved = false;
    if (existing) {
      await admin
        .from("user_wishlists")
        .delete()
        .eq("user_id", user.id)
        .eq("item_id", itemId);
    } else {
      await admin
        .from("user_wishlists")
        .upsert(
          { user_id: user.id, item_id: itemId },
          { onConflict: "user_id,item_id" }
        );
      saved = true;
    }

    const { data: allRows } = await admin
      .from("user_wishlists")
      .select("item_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    return c.json({
      dbConfigured: true,
      saved,
      wishlistIds: (allRows ?? []).map((r) => String(r.item_id)),
    });
  });

  router.put("/wishlist", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = WishlistBulkSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid wishlist items list." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false });
    }

    const admin = createSupabaseServiceClient(env);
    if (parsed.data.itemIds.length > 0) {
      await admin.from("user_wishlists").upsert(
        parsed.data.itemIds.map((itemId) => ({
          user_id: user.id,
          item_id: itemId,
        })),
        { onConflict: "user_id,item_id", ignoreDuplicates: true }
      );
    }

    const { data: allRows } = await admin
      .from("user_wishlists")
      .select("item_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    return c.json({
      dbConfigured: true,
      wishlistIds: (allRows ?? []).map((r) => String(r.item_id)),
    });
  });

  // --------------------------------------------------------------------------
  // 2. Synced Buyer Shopping Cart (`user_cart_items`)
  // --------------------------------------------------------------------------
  router.get("/cart", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, items: [] });
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("user_cart_items")
      .select(
        "item_id, item_type, slug, title, thumbnail_url, license_tier, unit_price_usd, unit_price_inr"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      return c.json({ error: "Unable to load saved cart." }, 500);
    }

    return c.json({
      dbConfigured: true,
      items: ((data ?? []) as CartRow[]).map(mapCartRow),
    });
  });

  router.post("/cart/items", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = CartItemSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid cart item payload." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false });
    }

    const admin = createSupabaseServiceClient(env);
    const item = parsed.data;
    const { error } = await admin.from("user_cart_items").upsert(
      {
        user_id: user.id,
        item_id: item.itemId,
        item_type: item.itemType,
        slug: item.slug,
        title: item.title,
        thumbnail_url: item.thumbnailUrl,
        license_tier: item.licenseTier,
        unit_price_usd: item.unitPriceUsd,
        unit_price_inr: item.unitPriceInr,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,item_id" }
    );

    if (error) {
      return c.json({ error: "Unable to save cart item." }, 500);
    }

    const { data } = await admin
      .from("user_cart_items")
      .select(
        "item_id, item_type, slug, title, thumbnail_url, license_tier, unit_price_usd, unit_price_inr"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    return c.json({
      dbConfigured: true,
      items: ((data ?? []) as CartRow[]).map(mapCartRow),
    });
  });

  router.delete("/cart/items/:itemId", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const itemIdParsed = ItemIdSchema.safeParse(c.req.param("itemId"));
    if (!itemIdParsed.success) {
      return c.json({ error: "Invalid item ID." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false });
    }

    const admin = createSupabaseServiceClient(env);
    await admin
      .from("user_cart_items")
      .delete()
      .eq("user_id", user.id)
      .eq("item_id", itemIdParsed.data);

    const { data } = await admin
      .from("user_cart_items")
      .select(
        "item_id, item_type, slug, title, thumbnail_url, license_tier, unit_price_usd, unit_price_inr"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    return c.json({
      dbConfigured: true,
      items: ((data ?? []) as CartRow[]).map(mapCartRow),
    });
  });

  router.delete("/cart", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, items: [] });
    }

    const admin = createSupabaseServiceClient(env);
    await admin.from("user_cart_items").delete().eq("user_id", user.id);

    return c.json({ dbConfigured: true, items: [] });
  });

  return router;
}
