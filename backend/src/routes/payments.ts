/**
 * ============================================================================
 * FILE: backend/src/routes/payments.ts
 * PURPOSE: Server-authoritative Razorpay payment system:
 *          - POST /payments/razorpay/create-order (calculates prices strictly from DB)
 *          - POST /payments/razorpay/verify (verifies popup HMAC + Razorpay API capture)
 *          - POST /payments/razorpay/webhook (verifies raw-body HMAC + amount match + idempotent license unlock)
 *          - GET  /payments/licenses (returns DB-verified owned licenses for logged-in buyer)
 * ============================================================================
 */
import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Hono } from "hono";
import { z } from "zod";
import {
  isRazorpayConfigured,
  isSupabaseConfigured,
  type BackendEnv,
} from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import {
  LicenseTierSchema,
  SupportedCurrencySchema,
  computeAuthoritativeOrderTotals,
  isPromoRowUsable,
  type CatalogItemRow,
  type PromoCodeRow,
} from "../lib/pricing.js";
import {
  createRazorpayOrder,
  fetchRazorpayPayment,
  generateCryptographicLicenseKey,
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from "../lib/razorpay.js";
import { sendAutomaticOrderReceiptEmail } from "../lib/receiptEmail.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import { EmailSchema } from "../lib/validators.js";
import {
  getHashedClientIp,
  resolveAuthenticatedUser,
} from "../middleware/security.js";

const CreateOrderSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().trim().min(1).max(80),
        licenseTier: LicenseTierSchema,
      })
    )
    .min(1)
    .max(25),
  currency: SupportedCurrencySchema,
  promoCode: z.string().trim().max(40).optional(),
  buyerEmail: EmailSchema.optional(),
});

const VerifyCheckoutSchema = z.object({
  razorpayOrderId: z.string().trim().min(8),
  razorpayPaymentId: z.string().trim().min(8),
  razorpaySignature: z.string().trim().min(16),
});

const PromoPreviewSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().trim().min(1).max(80),
        licenseTier: LicenseTierSchema,
      })
    )
    .min(1)
    .max(25),
  currency: SupportedCurrencySchema,
  promoCode: z.string().trim().min(1).max(40),
});

interface OrderRow {
  id: string;
  order_code: string;
  user_id: string;
  currency: string;
  total_minor: number;
  discount_minor?: number;
  promo_code?: string | null;
  buyer_email?: string;
  status: string;
  razorpay_order_id: string | null;
  receipt_sent_at?: string | null;
}

const ORDER_FULFILLMENT_SELECT =
  "id, order_code, user_id, currency, total_minor, discount_minor, promo_code, buyer_email, status, razorpay_order_id, receipt_sent_at";

interface OrderItemRow {
  item_id: string;
  item_type: "product" | "bundle";
  slug: string;
  title: string;
  license_tier: "personal" | "commercial";
  file_count_and_size: string;
}

/**
 * Atomically transitions an order from `pending` -> `paid` and issues unique
 * cryptographic licenses for every persisted line item (idempotent on retries).
 */
async function fulfillPaidOrderAndIssueLicenses(
  env: BackendEnv,
  admin: SupabaseClient,
  order: OrderRow,
  razorpayPaymentId: string | null
) {
  const { data: updatedOrder, error: updateErr } = await admin
    .from("orders")
    .update({
      status: "paid",
      razorpay_payment_id: razorpayPaymentId,
      paid_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (updateErr) {
    throw new Error(`Order fulfillment update failed: ${updateErr.message}`);
  }

  // Always check & ensure licenses exist (safe even on concurrent webhook/verify calls)
  const { data: lineItems, error: itemsErr } = await admin
    .from("order_items")
    .select(
      "item_id, item_type, slug, title, license_tier, file_count_and_size"
    )
    .eq("order_id", order.id);

  if (itemsErr || !lineItems) {
    throw new Error("Unable to read order line items for license issuance.");
  }

  const licensePayloads = (lineItems as OrderItemRow[]).map((item) => ({
    order_id: order.id,
    user_id: order.user_id,
    item_id: item.item_id,
    item_type: item.item_type,
    slug: item.slug,
    title: item.title,
    license_tier: item.license_tier,
    license_key: generateCryptographicLicenseKey(item.item_type),
    file_count_and_size: item.file_count_and_size,
    downloads_used: 0,
    max_downloads: 5,
  }));

  if (licensePayloads.length > 0) {
    const { error: licErr } = await admin
      .from("licenses")
      .upsert(licensePayloads, {
        onConflict: "order_id,item_id,license_tier",
        ignoreDuplicates: true,
      });

    if (licErr) {
      throw new Error(`License issuance failed: ${licErr.message}`);
    }
  }

  // Atomically claim & dispatch one automatic order receipt email per order
  const { data: receiptClaim } = await admin
    .from("orders")
    .update({ receipt_sent_at: new Date().toISOString() })
    .eq("id", order.id)
    .is("receipt_sent_at", null)
    .select("id")
    .maybeSingle();

  if (receiptClaim) {
    let recipientEmail = (order.buyer_email ?? "").trim();
    if (!recipientEmail) {
      const { data: authUser } = await admin.auth.admin.getUserById(
        order.user_id
      );
      recipientEmail = authUser?.user?.email ?? "";
    }

    const { data: issuedRows } = await admin
      .from("licenses")
      .select("title, license_tier, license_key, file_count_and_size")
      .eq("order_id", order.id);

    let sentReceipt = false;
    if (recipientEmail && issuedRows && issuedRows.length > 0) {
      const receiptRes = await sendAutomaticOrderReceiptEmail(env, {
        toEmail: recipientEmail,
        orderCode: order.order_code,
        currency: order.currency,
        totalMinor: order.total_minor,
        discountMinor: order.discount_minor ?? 0,
        promoCode: order.promo_code ?? null,
        purchasedAtIso: new Date().toISOString(),
        libraryUrl: `${env.FRONTEND_ORIGIN}/library`,
        items: issuedRows.map((r) => ({
          title: String(r.title),
          licenseTier:
            r.license_tier === "commercial" ? "commercial" : "personal",
          licenseKey: String(r.license_key),
          fileCountAndSize: String(r.file_count_and_size),
        })),
      });
      sentReceipt = receiptRes.sent;
    }

    if (!sentReceipt) {
      // Release claim so retries or admin overview reflect unsent receipts accurately
      await admin
        .from("orders")
        .update({ receipt_sent_at: null })
        .eq("id", order.id);
    }
  }

  return { newlyFulfilled: Boolean(updatedOrder) };
}

export function createPaymentRoutes(env: BackendEnv) {
  const router = new Hono();

  // --------------------------------------------------------------------------
  // 0. Server-Authoritative Product-Scoped Promo Preview
  // --------------------------------------------------------------------------
  router.post("/promo/preview", async (c) => {
    const rawBody = await c.req.json().catch(() => null);
    const parsed = PromoPreviewSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Enter a valid promo code and items." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Promo backend is not configured yet.",
          code: "PROMO_BACKEND_UNCONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const normalizedCode = parsed.data.promoCode.toUpperCase();
    const { data: foundPromo } = await admin
      .from("promo_codes")
      .select(
        "code, percent_off, label, is_active, expires_at, scope, applicable_item_ids"
      )
      .eq("code", normalizedCode)
      .maybeSingle();

    if (!isPromoRowUsable((foundPromo as PromoCodeRow | null) ?? null)) {
      return c.json(
        { error: `Promo code "${normalizedCode}" is invalid or expired.` },
        400
      );
    }

    const requestedIds = Array.from(
      new Set(parsed.data.items.map((item) => item.itemId))
    );
    const { data: catalogRows, error: catErr } = await admin
      .from("catalog_items")
      .select(
        "id, item_type, slug, title, price_usd, price_inr, commercial_multiplier, studio_multiplier, file_count_and_size, is_free, is_active"
      )
      .in("id", requestedIds)
      .eq("is_active", true);

    if (catErr || !catalogRows) {
      return c.json({ error: "Unable to load catalog pricing from DB." }, 500);
    }

    const catalogMap = new Map<string, CatalogItemRow>(
      (catalogRows as CatalogItemRow[]).map((row) => [row.id, row])
    );

    try {
      const totals = computeAuthoritativeOrderTotals({
        catalogMap,
        requestedItems: parsed.data.items,
        currency: parsed.data.currency,
        promo: foundPromo as PromoCodeRow,
      });

      return c.json({
        valid: true,
        code: totals.promoCode,
        label: totals.promoLabel,
        percentOff: totals.promoPercentOff,
        scope: totals.promoScope,
        eligibleItemIds: totals.eligibleItemIds,
        subtotalMinor: totals.subtotalMinor,
        discountMinor: totals.discountMinor,
        totalMinor: totals.totalMinor,
        currency: totals.currency,
      });
    } catch (err) {
      return c.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Promo code cannot be applied to these items.",
        },
        400
      );
    }
  });

  // --------------------------------------------------------------------------
  // 1. Server-Authoritative Razorpay Order Creation (Zero Trust on Client Prices)
  // --------------------------------------------------------------------------
  router.post("/razorpay/create-order", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user } = await resolveAuthenticatedUser(c, env);

    if (!user) {
      return c.json(
        { error: "Please sign in to complete checkout.", code: "UNAUTHORIZED" },
        401
      );
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = CreateOrderSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        { error: "Invalid checkout items or currency payload." },
        400
      );
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Supabase DB is not configured in backend/.env yet.",
          code: "AUTH_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const requestedIds = Array.from(
      new Set(parsed.data.items.map((item) => item.itemId))
    );

    const { data: catalogRows, error: catErr } = await admin
      .from("catalog_items")
      .select(
        "id, item_type, slug, title, price_usd, price_inr, commercial_multiplier, studio_multiplier, file_count_and_size, is_free, is_active"
      )
      .in("id", requestedIds)
      .eq("is_active", true);

    if (catErr || !catalogRows) {
      return c.json({ error: "Unable to load catalog pricing from DB." }, 500);
    }

    const catalogMap = new Map<string, CatalogItemRow>(
      (catalogRows as CatalogItemRow[]).map((row) => [row.id, row])
    );

    let promoRow: PromoCodeRow | null = null;
    if (parsed.data.promoCode) {
      const normalizedCode = parsed.data.promoCode.toUpperCase();
      const { data: foundPromo } = await admin
        .from("promo_codes")
        .select(
          "code, percent_off, label, is_active, expires_at, scope, applicable_item_ids"
        )
        .eq("code", normalizedCode)
        .maybeSingle();

      if (!isPromoRowUsable((foundPromo as PromoCodeRow | null) ?? null)) {
        return c.json(
          { error: `Promo code "${normalizedCode}" is invalid or expired.` },
          400
        );
      }
      promoRow = foundPromo as PromoCodeRow;
    }

    let totals;
    try {
      totals = computeAuthoritativeOrderTotals({
        catalogMap,
        requestedItems: parsed.data.items,
        currency: parsed.data.currency,
        promo: promoRow,
      });
    } catch (err) {
      return c.json(
        {
          error:
            err instanceof Error ? err.message : "Invalid order item request.",
        },
        400
      );
    }

    const orderCode = `ORD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const buyerEmail = parsed.data.buyerEmail ?? user.email ?? "";
    const minorFactor = totals.currency === "JPY" ? 1 : 100;
    const totalMajor = Number((totals.totalMinor / minorFactor).toFixed(2));

    // Free pack path (only allowed when DB totals strictly resolve to 0)
    if (totals.totalMinor === 0) {
      const { data: freeOrder, error: freeErr } = await admin
        .from("orders")
        .insert({
          order_code: orderCode,
          user_id: user.id,
          currency: totals.currency,
          total_amount: 0,
          subtotal_minor: 0,
          discount_minor: 0,
          total_minor: 0,
          buyer_email: buyerEmail,
          promo_code: totals.promoCode,
          payment_gateway: "free_unlock",
          status: "pending",
        })
        .select(ORDER_FULFILLMENT_SELECT)
        .single();

      if (freeErr || !freeOrder) {
        return c.json({ error: "Could not create free unlock order." }, 500);
      }

      const { error: freeItemsErr } = await admin.from("order_items").insert(
        totals.lines.map((line) => ({
          order_id: freeOrder.id,
          item_id: line.itemId,
          item_type: line.itemType,
          slug: line.slug,
          title: line.title,
          license_tier: line.licenseTier,
          file_count_and_size: line.fileCountAndSize,
          unit_amount_minor: line.unitAmountMinor,
        }))
      );

      if (freeItemsErr) {
        await admin.from("orders").delete().eq("id", freeOrder.id);
        return c.json({ error: "Could not save free unlock line items." }, 500);
      }

      await fulfillPaidOrderAndIssueLicenses(
        env,
        admin,
        freeOrder as OrderRow,
        null
      );

      await recordAuthAudit(env, {
        eventType: "free_order_unlocked",
        userId: user.id,
        ipHash,
        success: true,
      });

      return c.json({
        mode: "free_unlocked",
        orderCode,
        totalMinor: 0,
        currency: totals.currency,
      });
    }

    if (!isRazorpayConfigured(env)) {
      return c.json(
        {
          error:
            "Razorpay server credentials are not configured in backend/.env yet.",
          code: "PAYMENTS_NOT_CONFIGURED",
        },
        503
      );
    }

    let rzpOrder;
    try {
      rzpOrder = await createRazorpayOrder(env, {
        amountMinor: totals.totalMinor,
        currency: totals.currency,
        receipt: orderCode,
        notes: {
          order_code: orderCode,
          user_id: user.id,
        },
      });
    } catch {
      return c.json(
        { error: "Unable to create Razorpay order right now." },
        502
      );
    }

    const { data: createdOrder, error: orderErr } = await admin
      .from("orders")
      .insert({
        order_code: orderCode,
        user_id: user.id,
        currency: totals.currency,
        total_amount: totalMajor,
        subtotal_minor: totals.subtotalMinor,
        discount_minor: totals.discountMinor,
        total_minor: totals.totalMinor,
        buyer_email: buyerEmail,
        promo_code: totals.promoCode,
        payment_gateway: "razorpay",
        razorpay_order_id: rzpOrder.id,
        status: "pending",
      })
      .select("id")
      .single();

    if (orderErr || !createdOrder) {
      return c.json({ error: "Failed to persist pending order." }, 500);
    }

    const { error: orderItemsErr } = await admin.from("order_items").insert(
      totals.lines.map((line) => ({
        order_id: createdOrder.id,
        item_id: line.itemId,
        item_type: line.itemType,
        slug: line.slug,
        title: line.title,
        license_tier: line.licenseTier,
        file_count_and_size: line.fileCountAndSize,
        unit_amount_minor: line.unitAmountMinor,
      }))
    );

    if (orderItemsErr) {
      await admin.from("orders").delete().eq("id", createdOrder.id);
      return c.json({ error: "Failed to persist order line items." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "razorpay_order_created",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({
      mode: "razorpay",
      orderCode,
      razorpayOrderId: rzpOrder.id,
      keyId: env.RAZORPAY_KEY_ID,
      amountMinor: totals.totalMinor,
      subtotalMinor: totals.subtotalMinor,
      discountMinor: totals.discountMinor,
      currency: totals.currency,
    });
  });

  // --------------------------------------------------------------------------
  // 2. Client-Return Signature Verification + Server Payment Fetch
  // --------------------------------------------------------------------------
  router.post("/razorpay/verify", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user } = await resolveAuthenticatedUser(c, env);

    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = VerifyCheckoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid Razorpay verification payload." }, 400);
    }

    if (!isSupabaseConfigured(env) || !isRazorpayConfigured(env)) {
      return c.json({ error: "Payment backend not configured." }, 503);
    }

    const sigValid = verifyRazorpayCheckoutSignature(
      parsed.data.razorpayOrderId,
      parsed.data.razorpayPaymentId,
      parsed.data.razorpaySignature,
      env.RAZORPAY_KEY_SECRET
    );

    if (!sigValid) {
      await recordAuthAudit(env, {
        eventType: "razorpay_verify_failed",
        userId: user.id,
        ipHash,
        success: false,
        reason: "invalid_checkout_hmac",
      });
      return c.json({ error: "Invalid Razorpay payment signature." }, 400);
    }

    const admin = createSupabaseServiceClient(env);
    const { data: order } = await admin
      .from("orders")
      .select(ORDER_FULFILLMENT_SELECT)
      .eq("razorpay_order_id", parsed.data.razorpayOrderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!order) {
      return c.json({ error: "Matching order not found for user." }, 404);
    }

    if (order.status === "paid") {
      return c.json({ verified: true, orderCode: order.order_code });
    }

    // Confirm authoritative capture status & amount directly with Razorpay REST API
    let payment;
    try {
      payment = await fetchRazorpayPayment(env, parsed.data.razorpayPaymentId);
    } catch {
      return c.json(
        { error: "Unable to verify payment status with Razorpay." },
        502
      );
    }

    if (
      payment.status !== "captured" ||
      payment.order_id !== order.razorpay_order_id ||
      payment.amount !== order.total_minor ||
      payment.currency.toUpperCase() !== order.currency.toUpperCase()
    ) {
      await recordAuthAudit(env, {
        eventType: "razorpay_amount_or_status_mismatch",
        userId: user.id,
        ipHash,
        success: false,
        reason: `status=${payment.status},amount=${payment.amount}`,
      });
      return c.json(
        { error: "Payment is not captured or amount mismatched." },
        400
      );
    }

    await fulfillPaidOrderAndIssueLicenses(
      env,
      admin,
      order as OrderRow,
      payment.id
    );

    await recordAuthAudit(env, {
      eventType: "razorpay_payment_verified",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({ verified: true, orderCode: order.order_code });
  });

  // --------------------------------------------------------------------------
  // 3. Authoritative Razorpay Webhook (Raw Body HMAC-SHA256 + Idempotency)
  // --------------------------------------------------------------------------
  router.post("/razorpay/webhook", async (c) => {
    const ipHash = getHashedClientIp(c, env);

    if (!isSupabaseConfigured(env) || !env.RAZORPAY_WEBHOOK_SECRET) {
      return c.json({ error: "Webhook secret not configured." }, 503);
    }

    const rawBody = await c.req.text();
    const signature = c.req.header("x-razorpay-signature");

    if (
      !verifyRazorpayWebhookSignature(
        rawBody,
        signature,
        env.RAZORPAY_WEBHOOK_SECRET
      )
    ) {
      await recordAuthAudit(env, {
        eventType: "razorpay_webhook_rejected",
        ipHash,
        success: false,
        reason: "invalid_webhook_hmac",
      });
      return c.json({ error: "Invalid webhook signature." }, 401);
    }

    let payload: {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            status?: string;
          };
        };
        order?: {
          entity?: {
            id?: string;
            amount?: number;
            currency?: string;
            status?: string;
          };
        };
      };
    };

    try {
      payload = JSON.parse(rawBody);
    } catch {
      return c.json({ error: "Malformed webhook JSON." }, 400);
    }

    const eventType = payload.event ?? "";
    if (eventType !== "payment.captured" && eventType !== "order.paid") {
      return c.json({ received: true, ignored: true });
    }

    const paymentEntity = payload.payload?.payment?.entity;
    const orderEntity = payload.payload?.order?.entity;
    const razorpayOrderId = paymentEntity?.order_id ?? orderEntity?.id;
    const razorpayPaymentId = paymentEntity?.id ?? null;
    const paidAmount = paymentEntity?.amount ?? orderEntity?.amount;
    const paidCurrency = (
      paymentEntity?.currency ??
      orderEntity?.currency ??
      ""
    ).toUpperCase();

    if (!razorpayOrderId || typeof paidAmount !== "number") {
      return c.json({ error: "Missing Razorpay order or amount fields." }, 400);
    }

    if (eventType === "payment.captured" && paymentEntity?.status !== "captured") {
      return c.json({ received: true, ignored: true });
    }

    const eventId =
      c.req.header("x-razorpay-event-id")?.trim() ||
      `${eventType}:${razorpayOrderId}:${razorpayPaymentId ?? "none"}`;

    const admin = createSupabaseServiceClient(env);

    // Idempotency guard: ignore exact duplicate webhook deliveries cleanly
    const { data: existingEvent } = await admin
      .from("payment_webhook_events")
      .select("event_id")
      .eq("event_id", eventId)
      .maybeSingle();

    if (existingEvent) {
      return c.json({ received: true, duplicate: true });
    }

    const { data: order } = await admin
      .from("orders")
      .select(ORDER_FULFILLMENT_SELECT)
      .eq("razorpay_order_id", razorpayOrderId)
      .maybeSingle();

    if (!order) {
      return c.json({ error: "Order not found." }, 404);
    }

    // Strict Anti-Tamper Validation: paid amount & currency must match DB order exactly
    if (
      paidAmount !== order.total_minor ||
      paidCurrency !== order.currency.toUpperCase()
    ) {
      await recordAuthAudit(env, {
        eventType: "razorpay_webhook_amount_mismatch",
        userId: order.user_id,
        ipHash,
        success: false,
        reason: `expected=${order.total_minor}:${order.currency},got=${paidAmount}:${paidCurrency}`,
      });
      return c.json({ error: "Amount or currency mismatch." }, 400);
    }

    await fulfillPaidOrderAndIssueLicenses(
      env,
      admin,
      order as OrderRow,
      razorpayPaymentId
    );

    await admin.from("payment_webhook_events").insert({
      event_id: eventId,
      event_type: eventType,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
    });

    await recordAuthAudit(env, {
      eventType: "razorpay_webhook_fulfilled",
      userId: order.user_id,
      ipHash,
      success: true,
    });

    return c.json({ received: true, fulfilled: true });
  });

  // --------------------------------------------------------------------------
  // 4. Buyer DB-Verified Licenses (Protected Vault Read)
  // --------------------------------------------------------------------------
  router.get("/licenses", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json({ dbConfigured: false, licenses: [] });
    }

    const admin = createSupabaseServiceClient(env);
    const { data: rows, error } = await admin
      .from("licenses")
      .select(
        "item_id, item_type, slug, title, license_tier, license_key, file_count_and_size, downloads_used, max_downloads, created_at, orders!inner(order_code, status)"
      )
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .eq("orders.status", "paid")
      .order("created_at", { ascending: false });

    if (error || !rows) {
      return c.json({ error: "Unable to load licenses." }, 500);
    }

    return c.json({
      dbConfigured: true,
      licenses: rows.map((r) => {
        const ord = r.orders as unknown as { order_code?: string } | null;
        return {
          orderId: ord?.order_code ?? "ORD-VERIFIED",
          purchasedAt: r.created_at,
          itemId: r.item_id,
          itemType: r.item_type,
          slug: r.slug,
          title: r.title,
          licenseTier: r.license_tier,
          licenseKey: r.license_key,
          fileCountAndSize: r.file_count_and_size,
          downloadsUsed: r.downloads_used,
          maxDownloads: r.max_downloads,
        };
      }),
    });
  });

  return router;
}
