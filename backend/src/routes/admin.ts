/**
 * ============================================================================
 * FILE: backend/src/routes/admin.ts
 * PURPOSE: Isolated Admin Portal operational APIs protected strictly by
 *          `requireAdminSession` (`401`/`403`) + CSRF Origin checks:
 *          - GET  /admin/overview (revenue KPIs, orders, licenses, downloads, subscribers)
 *          - GET  /admin/catalog (all active/inactive items + `.zip` archive map)
 *          - POST /admin/catalog/:id/active (soft enable/disable SKU)
 *          - GET  /admin/orders (searchable paid/pending order log)
 *          - GET  /admin/licenses & POST /admin/licenses/:id/revoke (key control)
 *          - GET  /admin/promos, POST /admin/promos/upsert, DELETE /admin/promos/:code
 *          - GET  /admin/subscribers & GET /admin/audit-logs
 * ============================================================================
 */
import { Hono } from "hono";
import { z } from "zod";
import {
  isRazorpayConfigured,
  isRedisConfigured,
  isS3StorageConfigured,
  isSupabaseConfigured,
  type BackendEnv,
} from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import { sendAutomaticOrderReceiptEmail } from "../lib/receiptEmail.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import {
  getHashedClientIp,
  requireAdminSession,
} from "../middleware/security.js";

const ItemStatusSchema = z.object({
  isActive: z.boolean(),
});

const BulkItemStatusSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(80)).min(1).max(100),
  isActive: z.boolean(),
});

const RevokeLicenseSchema = z.object({
  revoked: z.boolean(),
});

const CustomerStatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
});

const UpsertPromoSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3)
    .max(32)
    .regex(/^[A-Z0-9_-]+$/, "Code may contain A-Z, 0-9, - and _"),
  percentOff: z.coerce.number().int().min(1).max(90),
  label: z.string().trim().min(2).max(120),
  isActive: z.boolean().default(true),
  expiresAt: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (val) => !val || !Number.isNaN(new Date(val).getTime()),
      "Expiry must be a valid date/time string."
    ),
  scope: z.enum(["all", "selected"]).default("all"),
  applicableItemIds: z.array(z.string().trim().min(1).max(80)).default([]),
});

export function createAdminRoutes(env: BackendEnv) {
  const router = new Hono();

  // --------------------------------------------------------------------------
  // 1. Overview KPIs
  // --------------------------------------------------------------------------
  router.get("/overview", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    const rawRange = c.req.query("range")?.trim().toLowerCase() ?? "30d";
    const rangeDays =
      rawRange === "7d" ? 7 : rawRange === "90d" ? 90 : rawRange === "all" ? null : 30;
    const cutoffIso = rangeDays
      ? new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    if (!isSupabaseConfigured(env)) {
      return c.json({
        dbConfigured: false,
        range: rawRange,
        integrations: {
          supabase: false,
          razorpay: isRazorpayConfigured(env),
          storage: isS3StorageConfigured(env),
          storageProvider: env.STORAGE_PROVIDER,
          receipts: Boolean(env.RESEND_API_KEY),
          redis: isRedisConfigured(env),
          turnstile: Boolean(env.TURNSTILE_SECRET_KEY),
        },
        stats: {
          paidOrders: 0,
          freebieOrders: 0,
          pendingOrders: 0,
          revenueByCurrency: {},
          activeLicenses: 0,
          revokedLicenses: 0,
          totalDownloads: 0,
          activeSubscribers: 0,
          catalogItemsCount: 0,
        },
        dailySeries: [],
        topItems: [],
        recentOrders: [],
        recentAuditLogs: [],
      });
    }

    const admin = createSupabaseServiceClient(env);

    const [ordersRes, licensesRes, subsRes, catalogRes, auditsRes] =
      await Promise.all([
        admin
          .from("orders")
          .select(
            "id, order_code, buyer_email, currency, total_amount, total_minor, promo_code, payment_gateway, status, receipt_sent_at, created_at, order_items(item_id, title, license_tier, unit_amount_minor)"
          )
          .order("created_at", { ascending: false })
          .limit(400),
        admin
          .from("licenses")
          .select("id, item_id, title, downloads_used, revoked_at"),
        admin
          .from("newsletter_subscribers")
          .select("id", { count: "exact", head: true })
          .in("status", ["subscribed", "active"]),
        admin
          .from("catalog_items")
          .select("id", { count: "exact", head: true }),
        admin
          .from("auth_audit_logs")
          .select("id, event_type, success, reason, created_at")
          .order("created_at", { ascending: false })
          .limit(12),
      ]);

    const allOrders = ordersRes.data ?? [];
    const orders = cutoffIso
      ? allOrders.filter((ord) => String(ord.created_at) >= cutoffIso)
      : allOrders;
    const licenses = licensesRes.data ?? [];

    const revenueByCurrency: Record<string, number> = {};
    const dailyMap = new Map<
      string,
      { date: string; orders: number; revenueUsd: number; revenueInr: number }
    >();
    const topItemMap = new Map<
      string,
      { itemId: string; title: string; orders: number; revenueUsd: number; revenueInr: number }
    >();

    let paidOrders = 0;
    let freebieOrders = 0;
    let pendingOrders = 0;

    for (const ord of orders) {
      if (ord.status === "paid") {
        paidOrders += 1;
        const curr = String(ord.currency ?? "USD").toUpperCase();
        const amt = Number(ord.total_amount ?? 0);
        if (amt <= 0) {
          freebieOrders += 1;
        }
        revenueByCurrency[curr] = Number(
          ((revenueByCurrency[curr] ?? 0) + amt).toFixed(2)
        );

        const dayKey = String(ord.created_at).slice(0, 10);
        const dayBucket = dailyMap.get(dayKey) ?? {
          date: dayKey,
          orders: 0,
          revenueUsd: 0,
          revenueInr: 0,
        };
        dayBucket.orders += 1;
        if (curr === "INR") dayBucket.revenueInr += amt;
        else dayBucket.revenueUsd += amt;
        dailyMap.set(dayKey, dayBucket);

        const lineItems = (ord.order_items ?? []) as {
          item_id?: string;
          title?: string;
          unit_amount_minor?: number;
        }[];
        for (const li of lineItems) {
          const itemId = String(li.item_id ?? "");
          if (!itemId) continue;
          const prev = topItemMap.get(itemId) ?? {
            itemId,
            title: String(li.title ?? itemId),
            orders: 0,
            revenueUsd: 0,
            revenueInr: 0,
          };
          prev.orders += 1;
          const major = Number(li.unit_amount_minor ?? 0) / (curr === "JPY" ? 1 : 100);
          if (curr === "INR") prev.revenueInr += major;
          else prev.revenueUsd += major;
          topItemMap.set(itemId, prev);
        }
      } else if (ord.status === "pending") {
        pendingOrders += 1;
      }
    }

    const dailySeries = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30);

    const topItems = Array.from(topItemMap.values())
      .sort((a, b) => b.orders - a.orders || b.revenueUsd - a.revenueUsd)
      .slice(0, 6);

    let activeLicenses = 0;
    let revokedLicenses = 0;
    let totalDownloads = 0;
    for (const lic of licenses) {
      if (lic.revoked_at) revokedLicenses += 1;
      else activeLicenses += 1;
      totalDownloads += Number(lic.downloads_used ?? 0);
    }

    return c.json({
      dbConfigured: true,
      range: rawRange,
      integrations: {
        supabase: true,
        razorpay: isRazorpayConfigured(env),
        storage: isS3StorageConfigured(env) || isSupabaseConfigured(env),
        storageProvider: env.STORAGE_PROVIDER,
        receipts: Boolean(env.RESEND_API_KEY),
        redis: isRedisConfigured(env),
        turnstile: Boolean(env.TURNSTILE_SECRET_KEY),
      },
      stats: {
        paidOrders,
        freebieOrders,
        pendingOrders,
        revenueByCurrency,
        activeLicenses,
        revokedLicenses,
        totalDownloads,
        activeSubscribers: subsRes.count ?? 0,
        catalogItemsCount: catalogRes.count ?? 0,
      },
      dailySeries,
      topItems,
      recentOrders: orders.slice(0, 8),
      recentAuditLogs: auditsRes.data ?? [],
    });
  });

  // --------------------------------------------------------------------------
  // 2. Full Admin Catalog List (Active + Drafts + Private `.zip` Attachment)
  // --------------------------------------------------------------------------
  router.get("/catalog", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, items: [] });
    }

    const admin = createSupabaseServiceClient(env);
    const [{ data: catalogRows, error }, { data: archiveRows }] =
      await Promise.all([
        admin
          .from("catalog_items")
          .select(
            "id, item_type, slug, title, category, badge, tagline, price_usd, price_inr, commercial_multiplier, compare_at_usd, compare_at_inr, file_count_and_size, is_free, is_featured, is_bestseller, is_active, preview_media, specs, summary_30_sec, whats_included, bundle_meta, updated_at"
          )
          .order("updated_at", { ascending: false }),
        admin
          .from("asset_storage_objects")
          .select("item_id, object_key, file_name, updated_at"),
      ]);

    if (error) {
      return c.json({ error: "Unable to load catalog items." }, 500);
    }

    const archiveMap = new Map(
      (archiveRows ?? []).map((a) => [String(a.item_id), a])
    );

    const items = (catalogRows ?? []).map((row) => ({
      ...row,
      archive: archiveMap.get(String(row.id)) ?? null,
    }));

    return c.json({ dbConfigured: true, items });
  });

  router.post("/catalog/:id/active", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(c, env);
    if (denied || !user) return denied!;

    const itemId = c.req.param("id").trim();
    const rawBody = await c.req.json().catch(() => null);
    const parsed = ItemStatusSchema.safeParse(rawBody);
    if (!itemId || !parsed.success) {
      return c.json({ error: "Invalid status payload." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const { error } = await admin
      .from("catalog_items")
      .update({
        is_active: parsed.data.isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", itemId);

    if (error) {
      return c.json({ error: "Failed to update item visibility." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "admin_catalog_status_updated",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({ ok: true, id: itemId, isActive: parsed.data.isActive });
  });

  router.post("/catalog/bulk-active", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(c, env);
    if (denied || !user) return denied!;

    const rawBody = await c.req.json().catch(() => null);
    const parsed = BulkItemStatusSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid bulk catalog update payload." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const uniqueIds = Array.from(new Set(parsed.data.ids));
    const { error } = await admin
      .from("catalog_items")
      .update({
        is_active: parsed.data.isActive,
        updated_at: new Date().toISOString(),
      })
      .in("id", uniqueIds);

    if (error) {
      return c.json({ error: "Bulk visibility update failed." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "admin_catalog_bulk_status_updated",
      userId: user.id,
      ipHash,
      success: true,
      reason: `${uniqueIds.length} items -> ${parsed.data.isActive ? "active" : "draft"}`,
    });

    return c.json({
      ok: true,
      updatedCount: uniqueIds.length,
      isActive: parsed.data.isActive,
    });
  });

  // --------------------------------------------------------------------------
  // 3. Orders & Licenses Control (With Instant Revoke / Restore)
  // --------------------------------------------------------------------------
  router.get("/orders", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, orders: [] });
    }

    const q = c.req.query("q")?.trim().toLowerCase() ?? "";
    const status = c.req.query("status")?.trim().toLowerCase() ?? "all";

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("orders")
      .select(
        "id, order_code, buyer_email, currency, total_amount, subtotal_minor, discount_minor, total_minor, promo_code, payment_gateway, razorpay_order_id, razorpay_payment_id, status, receipt_sent_at, paid_at, created_at, order_items(item_id, title, license_tier)"
      )
      .order("created_at", { ascending: false })
      .limit(150);

    if (error) {
      return c.json({ error: "Unable to load orders." }, 500);
    }

    const filtered = (data ?? []).filter((ord) => {
      if (status !== "all" && ord.status !== status) return false;
      if (!q) return true;
      const hay = `${ord.order_code} ${ord.buyer_email} ${ord.razorpay_payment_id ?? ""} ${ord.promo_code ?? ""}`.toLowerCase();
      return hay.includes(q);
    });

    return c.json({ dbConfigured: true, orders: filtered });
  });

  router.get("/orders/:id", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    const orderId = c.req.param("id").trim();
    if (!orderId) {
      return c.json({ error: "Order ID is required." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const [{ data: order, error }, { data: licenses }] = await Promise.all([
      admin
        .from("orders")
        .select(
          "id, user_id, order_code, buyer_email, currency, total_amount, subtotal_minor, discount_minor, total_minor, promo_code, payment_gateway, razorpay_order_id, razorpay_payment_id, status, receipt_sent_at, paid_at, created_at, order_items(id, item_id, item_type, slug, title, license_tier, file_count_and_size, unit_amount_minor)"
        )
        .eq("id", orderId)
        .maybeSingle(),
      admin
        .from("licenses")
        .select(
          "id, item_id, item_type, slug, title, license_tier, license_key, downloads_used, max_downloads, revoked_at, created_at"
        )
        .eq("order_id", orderId),
    ]);

    if (error || !order) {
      return c.json({ error: "Order not found." }, 404);
    }

    return c.json({ order, licenses: licenses ?? [] });
  });

  router.post("/orders/:id/resend-receipt", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(c, env);
    if (denied || !user) return denied!;

    const orderId = c.req.param("id").trim();
    if (!orderId) {
      return c.json({ error: "Order ID is required." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const [{ data: order }, { data: licenses }] = await Promise.all([
      admin
        .from("orders")
        .select(
          "id, order_code, buyer_email, currency, total_minor, discount_minor, promo_code, status, paid_at, created_at"
        )
        .eq("id", orderId)
        .maybeSingle(),
      admin
        .from("licenses")
        .select("title, license_tier, license_key")
        .eq("order_id", orderId),
    ]);

    if (!order) {
      return c.json({ error: "Order not found." }, 404);
    }
    if (order.status !== "paid") {
      return c.json(
        { error: "Receipts can only be resent for paid orders." },
        400
      );
    }
    if (!order.buyer_email) {
      return c.json({ error: "Buyer email is missing on this order." }, 400);
    }

    const sendRes = await sendAutomaticOrderReceiptEmail(env, {
      toEmail: order.buyer_email,
      orderCode: order.order_code,
      currency: order.currency,
      totalMinor: Number(order.total_minor ?? 0),
      discountMinor: Number(order.discount_minor ?? 0),
      promoCode: order.promo_code,
      purchasedAtIso: String(order.paid_at ?? order.created_at),
      libraryUrl: `${env.FRONTEND_ORIGIN}/library`,
      items: (licenses ?? []).map((lic) => ({
        title: String(lic.title ?? "Digital Asset"),
        licenseTier:
          lic.license_tier === "commercial" ? "commercial" : "personal",
        licenseKey: String(lic.license_key),
        fileCountAndSize: "Verified Release Archive",
      })),
    });

    if (!sendRes.sent) {
      await recordAuthAudit(env, {
        eventType: "admin_receipt_resend_failed",
        userId: user.id,
        ipHash,
        success: false,
        reason: sendRes.skippedReason ?? "email_failed",
      });
      return c.json(
        {
          error:
            sendRes.skippedReason === "resend_not_configured"
              ? "RESEND_API_KEY is not configured on backend."
              : `Email delivery failed (${sendRes.skippedReason ?? "unknown"}).`,
        },
        502
      );
    }

    const sentAt = new Date().toISOString();
    await admin
      .from("orders")
      .update({ receipt_sent_at: sentAt })
      .eq("id", orderId);

    await recordAuthAudit(env, {
      eventType: "admin_receipt_resent",
      userId: user.id,
      ipHash,
      success: true,
      reason: order.order_code,
    });

    return c.json({ ok: true, receiptSentAt: sentAt });
  });

  router.get("/licenses", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, licenses: [] });
    }

    const q = c.req.query("q")?.trim().toLowerCase() ?? "";
    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("licenses")
      .select(
        "id, item_id, item_type, slug, title, license_tier, license_key, downloads_used, max_downloads, revoked_at, created_at, orders(order_code, buyer_email, status)"
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return c.json({ error: "Unable to load licenses." }, 500);
    }

    const filtered = (data ?? []).filter((lic) => {
      if (!q) return true;
      const ord = lic.orders as { order_code?: string; buyer_email?: string } | null;
      const hay = `${lic.license_key} ${lic.title} ${ord?.order_code ?? ""} ${ord?.buyer_email ?? ""}`.toLowerCase();
      return hay.includes(q);
    });

    return c.json({ dbConfigured: true, licenses: filtered });
  });

  router.post("/licenses/:id/revoke", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(c, env);
    if (denied || !user) return denied!;

    const licenseId = c.req.param("id").trim();
    const rawBody = await c.req.json().catch(() => null);
    const parsed = RevokeLicenseSchema.safeParse(rawBody);
    if (!licenseId || !parsed.success) {
      return c.json({ error: "Invalid revoke payload." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const revokedAt = parsed.data.revoked ? new Date().toISOString() : null;
    const { error } = await admin
      .from("licenses")
      .update({ revoked_at: revokedAt })
      .eq("id", licenseId);

    if (error) {
      return c.json({ error: "Unable to update license status." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: parsed.data.revoked
        ? "admin_license_revoked"
        : "admin_license_restored",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({ ok: true, id: licenseId, revokedAt });
  });

  router.post("/licenses/:id/reset-downloads", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(c, env);
    if (denied || !user) return denied!;

    const licenseId = c.req.param("id").trim();
    if (!licenseId) {
      return c.json({ error: "License ID is required." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const { error } = await admin
      .from("licenses")
      .update({ downloads_used: 0 })
      .eq("id", licenseId);

    if (error) {
      return c.json({ error: "Unable to reset download counter." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "admin_license_downloads_reset",
      userId: user.id,
      ipHash,
      success: true,
      reason: licenseId,
    });

    return c.json({ ok: true, id: licenseId, downloadsUsed: 0 });
  });

  // --------------------------------------------------------------------------
  // 4. Scoped Promo Codes Manager
  // --------------------------------------------------------------------------
  router.get("/promos", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, promos: [] });
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("promo_codes")
      .select(
        "code, percent_off, label, is_active, expires_at, scope, applicable_item_ids"
      )
      .order("code", { ascending: true });

    if (error) {
      return c.json({ error: "Unable to load promo codes." }, 500);
    }

    return c.json({ dbConfigured: true, promos: data ?? [] });
  });

  router.post("/promos/upsert", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(
      c,
      env,
      "admin_promo_denied"
    );
    if (denied || !user) return denied!;

    const rawBody = await c.req.json().catch(() => null);
    const parsed = UpsertPromoSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid promo payload." },
        400
      );
    }

    const p = parsed.data;
    if (p.scope === "selected" && p.applicableItemIds.length === 0) {
      return c.json(
        { error: "Select at least one product or bundle for a scoped promo." },
        400
      );
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const { error } = await admin.from("promo_codes").upsert(
      {
        code: p.code,
        percent_off: p.percentOff,
        label: p.label,
        is_active: p.isActive,
        expires_at: p.expiresAt || null,
        scope: p.scope,
        applicable_item_ids:
          p.scope === "selected" ? Array.from(new Set(p.applicableItemIds)) : [],
      },
      { onConflict: "code" }
    );

    if (error) {
      return c.json({ error: "Failed to save promo code." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "admin_promo_upserted",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({ ok: true, code: p.code });
  });

  router.delete("/promos/:code", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(c, env);
    if (denied || !user) return denied!;

    const code = c.req.param("code").trim().toUpperCase();
    if (!code) {
      return c.json({ error: "Promo code is required." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const { error } = await admin.from("promo_codes").delete().eq("code", code);

    if (error) {
      return c.json({ error: "Unable to delete promo code." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "admin_promo_deleted",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({ ok: true, code });
  });

  // --------------------------------------------------------------------------
  // 5. Newsletter Subscribers & Audit Logs
  // --------------------------------------------------------------------------
  router.get("/subscribers", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, subscribers: [] });
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("newsletter_subscribers")
      .select("id, email, status, source, subscribed_at, unsubscribed_at")
      .order("subscribed_at", { ascending: false })
      .limit(500);

    if (error) {
      return c.json({ error: "Unable to load subscribers." }, 500);
    }

    return c.json({ dbConfigured: true, subscribers: data ?? [] });
  });

  router.get("/audit-logs", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, logs: [] });
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("auth_audit_logs")
      .select("id, event_type, user_id, success, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return c.json({ error: "Unable to load audit logs." }, 500);
    }

    return c.json({ dbConfigured: true, logs: data ?? [] });
  });

  // --------------------------------------------------------------------------
  // 6. Customers Directory & Account Status Control
  // --------------------------------------------------------------------------
  router.get("/customers", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, customers: [] });
    }

    const q = c.req.query("q")?.trim().toLowerCase() ?? "";
    const statusFilter = c.req.query("status")?.trim().toLowerCase() ?? "all";

    const admin = createSupabaseServiceClient(env);
    const [profilesRes, ordersRes, licensesRes] = await Promise.all([
      admin
        .from("profiles")
        .select("id, role, full_name, email, phone_e164, status, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(300),
      admin
        .from("orders")
        .select("user_id, currency, total_amount, status")
        .eq("status", "paid"),
      admin
        .from("licenses")
        .select("user_id, revoked_at"),
    ]);

    if (profilesRes.error) {
      return c.json({ error: "Unable to load customers." }, 500);
    }

    const orderStats = new Map<
      string,
      { ordersCount: number; spendByCurrency: Record<string, number> }
    >();
    for (const ord of ordersRes.data ?? []) {
      const uid = String(ord.user_id ?? "");
      if (!uid) continue;
      const bucket = orderStats.get(uid) ?? {
        ordersCount: 0,
        spendByCurrency: {},
      };
      bucket.ordersCount += 1;
      const curr = String(ord.currency ?? "USD").toUpperCase();
      bucket.spendByCurrency[curr] = Number(
        ((bucket.spendByCurrency[curr] ?? 0) + Number(ord.total_amount ?? 0)).toFixed(2)
      );
      orderStats.set(uid, bucket);
    }

    const licenseCounts = new Map<string, number>();
    for (const lic of licensesRes.data ?? []) {
      if (lic.revoked_at) continue;
      const uid = String(lic.user_id ?? "");
      if (!uid) continue;
      licenseCounts.set(uid, (licenseCounts.get(uid) ?? 0) + 1);
    }

    const customers = (profilesRes.data ?? [])
      .map((prof) => {
        const stats = orderStats.get(String(prof.id)) ?? {
          ordersCount: 0,
          spendByCurrency: {},
        };
        return {
          ...prof,
          ordersCount: stats.ordersCount,
          spendByCurrency: stats.spendByCurrency,
          activeLicensesCount: licenseCounts.get(String(prof.id)) ?? 0,
        };
      })
      .filter((cust) => {
        if (statusFilter !== "all" && cust.status !== statusFilter) return false;
        if (!q) return true;
        const hay = `${cust.full_name ?? ""} ${cust.email ?? ""} ${cust.phone_e164 ?? ""} ${cust.role}`.toLowerCase();
        return hay.includes(q);
      });

    return c.json({ dbConfigured: true, customers });
  });

  router.post("/customers/:id/status", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(c, env);
    if (denied || !user) return denied!;

    const targetId = c.req.param("id").trim();
    const rawBody = await c.req.json().catch(() => null);
    const parsed = CustomerStatusSchema.safeParse(rawBody);
    if (!targetId || !parsed.success) {
      return c.json({ error: "Invalid customer status payload." }, 400);
    }

    if (targetId === user.id) {
      return c.json(
        { error: "You cannot suspend your own operator account." },
        400
      );
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ error: "Database not configured." }, 503);
    }

    const admin = createSupabaseServiceClient(env);
    const { data: targetProfile } = await admin
      .from("profiles")
      .select("id, role")
      .eq("id", targetId)
      .maybeSingle();

    if (!targetProfile) {
      return c.json({ error: "Customer not found." }, 404);
    }
    if (targetProfile.role === "admin") {
      return c.json(
        { error: "Admin operator accounts must be updated directly in Supabase." },
        403
      );
    }

    const { error } = await admin
      .from("profiles")
      .update({
        status: parsed.data.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", targetId);

    if (error) {
      return c.json({ error: "Unable to update customer status." }, 500);
    }

    await recordAuthAudit(env, {
      eventType:
        parsed.data.status === "suspended"
          ? "admin_customer_suspended"
          : "admin_customer_reactivated",
      userId: user.id,
      ipHash,
      success: true,
      reason: targetId,
    });

    return c.json({ ok: true, id: targetId, status: parsed.data.status });
  });

  // --------------------------------------------------------------------------
  // 7. Store Settings & Integration Health
  // --------------------------------------------------------------------------
  router.get("/settings", async (c) => {
    const { denied } = await requireAdminSession(c, env);
    if (denied) return denied;

    const baseIntegrations = {
      supabase: isSupabaseConfigured(env),
      razorpay: isRazorpayConfigured(env),
      storageProvider: env.STORAGE_PROVIDER,
      privateBucket: env.PRIVATE_STORAGE_BUCKET,
      storageConfigured: isS3StorageConfigured(env) || isSupabaseConfigured(env),
      resendReceipts: Boolean(env.RESEND_API_KEY),
      receiptFromEmail: env.RECEIPT_FROM_EMAIL,
      turnstile: Boolean(env.TURNSTILE_SECRET_KEY),
      redisRateLimit: isRedisConfigured(env),
      storefrontOrigin: env.FRONTEND_ORIGIN,
      adminOrigin: env.ADMIN_ORIGIN,
      nodeEnv: env.NODE_ENV,
    };

    if (!isSupabaseConfigured(env)) {
      return c.json({
        dbConfigured: false,
        integrations: baseIntegrations,
        admins: [],
      });
    }

    const admin = createSupabaseServiceClient(env);
    const { data: admins } = await admin
      .from("profiles")
      .select("id, full_name, email, phone_e164, status, created_at")
      .eq("role", "admin")
      .order("created_at", { ascending: true });

    return c.json({
      dbConfigured: true,
      integrations: baseIntegrations,
      admins: admins ?? [],
    });
  });

  return router;
}
