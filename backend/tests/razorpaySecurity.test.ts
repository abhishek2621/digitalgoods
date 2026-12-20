/**
 * ============================================================================
 * FILE: backend/tests/razorpaySecurity.test.ts
 * PURPOSE: Automated security tests for server-authoritative pricing, zero-float
 *          minor-unit math, webhook/checkout HMAC verification, CSRF checks,
 *          and unauthorized payment rejection.
 * ============================================================================
 */
import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { createBackendApp } from "../src/app.js";
import { loadBackendEnv } from "../src/config/env.js";
import {
  computeAuthoritativeOrderTotals,
  type CatalogItemRow,
  type PromoCodeRow,
} from "../src/lib/pricing.js";
import {
  generateCryptographicLicenseKey,
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from "../src/lib/razorpay.js";

const TEST_CATALOG = new Map<string, CatalogItemRow>([
  [
    "prod-aether-vrm",
    {
      id: "prod-aether-vrm",
      item_type: "product",
      slug: "aether-cyber-vrm-avatar-studio",
      title: "Aether Cyber VRM Avatar Studio",
      price_usd: "39.00",
      price_inr: "3299.00",
      commercial_multiplier: "1.80",
      studio_multiplier: "2.80",
      file_count_and_size: "48 Files · 1.24 GB",
      is_free: false,
      is_active: true,
    },
  ],
  [
    "prod-starter-avatar-free",
    {
      id: "prod-starter-avatar-free",
      item_type: "product",
      slug: "minimalist-creator-avatar-starter",
      title: "Minimalist Creator Avatar Starter",
      price_usd: "0.00",
      price_inr: "0.00",
      commercial_multiplier: "1.00",
      studio_multiplier: "3.00",
      file_count_and_size: "8 Files · 48 MB",
      is_free: true,
      is_active: true,
    },
  ],
  [
    "prod-retired",
    {
      id: "prod-retired",
      item_type: "product",
      slug: "retired-pack",
      title: "Retired Pack",
      price_usd: "20.00",
      price_inr: "1599.00",
      commercial_multiplier: "1.80",
      studio_multiplier: "3.00",
      file_count_and_size: "10 Files",
      is_free: false,
      is_active: false,
    },
  ],
]);

const LAUNCH20_PROMO: PromoCodeRow = {
  code: "LAUNCH20",
  percent_off: 20,
  label: "20% Launch Offer",
  is_active: true,
  expires_at: null,
};

describe("Server-authoritative pricing engine", () => {
  it("computes exact INR paise & commercial multiplier + promo discount purely from DB rows", () => {
    const totals = computeAuthoritativeOrderTotals({
      catalogMap: TEST_CATALOG,
      requestedItems: [
        { itemId: "prod-aether-vrm", licenseTier: "commercial" },
      ],
      currency: "INR",
      promo: LAUNCH20_PROMO,
    });

    // 3299 * 1.8 = 5938.2 -> Math.round = 5938 INR -> 593800 paise
    expect(totals.subtotalMinor).toBe(593800);
    // 20% off 593800 = 118760 paise
    expect(totals.discountMinor).toBe(118760);
    expect(totals.totalMinor).toBe(475040);
  });

  it("handles zero-decimal JPY minor units correctly without x100 bug", () => {
    const totals = computeAuthoritativeOrderTotals({
      catalogMap: TEST_CATALOG,
      requestedItems: [
        { itemId: "prod-aether-vrm", licenseTier: "personal" },
      ],
      currency: "JPY",
      promo: null,
    });

    // 39 * 155 = 6045 JPY -> minorFactor = 1 -> 6045
    expect(totals.totalMinor).toBe(6045);
  });

  it("rejects inactive SKUs, unknown SKUs, and duplicate items", () => {
    expect(() =>
      computeAuthoritativeOrderTotals({
        catalogMap: TEST_CATALOG,
        requestedItems: [{ itemId: "prod-retired", licenseTier: "personal" }],
        currency: "USD",
        promo: null,
      })
    ).toThrow(/unavailable/);

    expect(() =>
      computeAuthoritativeOrderTotals({
        catalogMap: TEST_CATALOG,
        requestedItems: [
          { itemId: "prod-aether-vrm", licenseTier: "personal" },
          { itemId: "prod-aether-vrm", licenseTier: "personal" },
        ],
        currency: "USD",
        promo: null,
      })
    ).toThrow(/Duplicate/);
  });

  it("ignores expired promos cleanly", () => {
    const expired: PromoCodeRow = {
      ...LAUNCH20_PROMO,
      expires_at: "2020-01-01T00:00:00.000Z",
    };
    const totals = computeAuthoritativeOrderTotals({
      catalogMap: TEST_CATALOG,
      requestedItems: [
        { itemId: "prod-aether-vrm", licenseTier: "personal" },
      ],
      currency: "USD",
      promo: expired,
    });
    expect(totals.promoCode).toBeNull();
    expect(totals.discountMinor).toBe(0);
    expect(totals.totalMinor).toBe(3900);
  });
});

describe("Razorpay cryptographic HMAC & license generation", () => {
  it("verifies raw-body webhook HMAC-SHA256 and rejects tampered payloads", () => {
    const secret = "whsec_test_super_secret_key_123456";
    const rawBody = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: "pay_123", amount: 329900 } } },
    });
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(rawBody, "utf8")
      .digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, validSig, secret)).toBe(true);

    // Tampering a single digit in amount breaks signature immediately
    const tamperedBody = rawBody.replace("329900", "100");
    expect(
      verifyRazorpayWebhookSignature(tamperedBody, validSig, secret)
    ).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, "deadbeef", secret)).toBe(
      false
    );
  });

  it("verifies Razorpay Checkout signature (`order_id|payment_id`)", () => {
    const keySecret = "rzp_secret_1234567890abcdef";
    const sig = crypto
      .createHmac("sha256", keySecret)
      .update("order_ABC|pay_XYZ", "utf8")
      .digest("hex");

    expect(
      verifyRazorpayCheckoutSignature("order_ABC", "pay_XYZ", sig, keySecret)
    ).toBe(true);
    expect(
      verifyRazorpayCheckoutSignature("order_OTHER", "pay_XYZ", sig, keySecret)
    ).toBe(false);
  });

  it("generates unique cryptographic license keys", () => {
    const a = generateCryptographicLicenseKey("product");
    const b = generateCryptographicLicenseKey("bundle");
    expect(a).toMatch(/^KV-ASST-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(b).toMatch(/^KV-BNDL-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(a).not.toBe(b);
  });
});

describe("HTTP payment endpoint access & webhook guards", () => {
  const env = loadBackendEnv({
    NODE_ENV: "test",
    PORT: "4000",
    FRONTEND_ORIGIN: "http://localhost:3000",
    AUTH_COOKIE_SECRET: "test-secret-key-at-least-32-characters-long-0001",
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_ANON_KEY: "anon-key-length-more-than-twenty-chars",
    SUPABASE_SERVICE_ROLE_KEY: "service-role-length-more-than-twenty-chars",
    RAZORPAY_WEBHOOK_SECRET: "whsec_test_super_secret_key_123456",
  });

  it("requires Origin CSRF check and authentication on create-order", async () => {
    const { app } = createBackendApp(env);

    // Cross-site Origin blocked with 403
    const csrfBlocked = await app.request("/payments/razorpay/create-order", {
      method: "POST",
      headers: { Origin: "https://attacker.example" },
    });
    expect(csrfBlocked.status).toBe(403);

    // Valid Origin without session cookie returns 401
    const unauth = await app.request("/payments/razorpay/create-order", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        currency: "INR",
        items: [{ itemId: "prod-aether-vrm", licenseTier: "personal" }],
      }),
    });
    expect(unauth.status).toBe(401);
  });

  it("rejects webhooks with missing or forged HMAC signature with 401", async () => {
    const { app } = createBackendApp(env);

    const forged = await app.request("/payments/razorpay/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "0000000000000000000000000000000000000000000000000000000000000000",
      },
      body: JSON.stringify({ event: "payment.captured" }),
    });
    expect(forged.status).toBe(401);
  });

  it("applies product-scoped promo codes ONLY to eligible items in mixed carts and rejects non-matching carts", () => {
    const mixedCatalog = new Map(TEST_CATALOG);
    mixedCatalog.set("prod-obsidian-icons", {
      id: "prod-obsidian-icons",
      item_type: "product",
      slug: "obsidian-3d-glass-icon-pack",
      title: "Obsidian 3D Glass Icon Pack",
      price_usd: "24.00",
      price_inr: "1999.00",
      commercial_multiplier: "1.80",
      file_count_and_size: "120 Icons",
      is_free: false,
      is_active: true,
    });

    const avatarOnlyPromo: PromoCodeRow = {
      code: "AVATAR25",
      percent_off: 25,
      label: "25% Off Selected Avatar Kits",
      is_active: true,
      expires_at: null,
      scope: "selected",
      applicable_item_ids: ["prod-aether-vrm"],
    };

    // Mixed cart: prod-aether-vrm ($39) IS eligible; prod-obsidian-icons ($24) is NOT
    const mixedTotals = computeAuthoritativeOrderTotals({
      catalogMap: mixedCatalog,
      requestedItems: [
        { itemId: "prod-aether-vrm", licenseTier: "personal" },
        { itemId: "prod-obsidian-icons", licenseTier: "personal" },
      ],
      currency: "USD",
      promo: avatarOnlyPromo,
    });

    expect(mixedTotals.subtotalMinor).toBe(6300);
    // 25% of 3900 ($39) = 975 cents; 2400 ($24) is untouched
    expect(mixedTotals.discountMinor).toBe(975);
    expect(mixedTotals.totalMinor).toBe(5325);
    expect(mixedTotals.eligibleItemIds).toEqual(["prod-aether-vrm"]);

    // Cart containing ONLY ineligible item must be rejected
    expect(() =>
      computeAuthoritativeOrderTotals({
        catalogMap: mixedCatalog,
        requestedItems: [
          { itemId: "prod-obsidian-icons", licenseTier: "personal" },
        ],
        currency: "USD",
        promo: avatarOnlyPromo,
      })
    ).toThrow(/selected products/i);
  });
});
