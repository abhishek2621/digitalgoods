/**
 * ============================================================================
 * FILE: backend/tests/accountAndReceiptSecurity.test.ts
 * PURPOSE: Automated tests for Wishlist/Cart auth + CSRF protection,
 *          promo preview route security, and XSS-safe automatic receipt emails.
 * ============================================================================
 */
import { describe, expect, it } from "vitest";
import { createBackendApp } from "../src/app.js";
import { loadBackendEnv } from "../src/config/env.js";
import { buildOrderReceiptEmailContent } from "../src/lib/receiptEmail.js";

describe("Wishlist, Cart, Promo Preview & Order Receipt Security", () => {
  const env = loadBackendEnv({
    NODE_ENV: "test",
    FRONTEND_ORIGIN: "http://localhost:3000",
    AUTH_COOKIE_SECRET: "test-secret-0123456789abcdef0123456789abcdef",
  });

  it("requires valid session auth on /account/wishlist and /account/cart reads", async () => {
    const { app } = createBackendApp(env);

    const wishlistRes = await app.request("/account/wishlist", { method: "GET" });
    expect(wishlistRes.status).toBe(401);

    const cartRes = await app.request("/account/cart", { method: "GET" });
    expect(cartRes.status).toBe(401);
  });

  it("blocks cross-origin CSRF mutations on /account/* and /payments/promo/preview", async () => {
    const { app } = createBackendApp(env);

    const csrfWishlist = await app.request("/account/wishlist/toggle", {
      method: "POST",
      headers: {
        Origin: "https://evil.attacker",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ itemId: "prod-aether-vrm" }),
    });
    expect(csrfWishlist.status).toBe(403);

    const csrfCart = await app.request("/account/cart/items", {
      method: "POST",
      headers: {
        Origin: "https://evil.attacker",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ itemId: "prod-aether-vrm" }),
    });
    expect(csrfCart.status).toBe(403);

    const csrfPromo = await app.request("/payments/promo/preview", {
      method: "POST",
      headers: {
        Origin: "https://evil.attacker",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        promoCode: "AVATAR25",
        currency: "USD",
        items: [{ itemId: "prod-aether-vrm", licenseTier: "personal" }],
      }),
    });
    expect(csrfPromo.status).toBe(403);
  });

  it("builds HTML-escaped automatic order receipt emails with license keys and library link", () => {
    const content = buildOrderReceiptEmailContent({
      toEmail: "buyer@example.com",
      orderCode: "ORD-99A1B2",
      currency: "INR",
      totalMinor: 263900,
      discountMinor: 66000,
      promoCode: "LAUNCH20",
      purchasedAtIso: "2026-12-20T05:30:00.000Z",
      libraryUrl: "https://kromavault.store/library",
      items: [
        {
          title: '<script>alert("xss")</script> Avatar Pack',
          licenseTier: "commercial",
          licenseKey: "KV-ASST-AB12-CD34",
          fileCountAndSize: "48 Files · 1.24 GB",
        },
      ],
    });

    expect(content.subject).toContain("ORD-99A1B2");
    expect(content.html).not.toContain("<script>");
    expect(content.html).toContain("&lt;script&gt;");
    expect(content.html).toContain("KV-ASST-AB12-CD34");
    expect(content.html).toContain("COMMERCIAL LICENSE");
    expect(content.html).toContain("https://kromavault.store/library");
    expect(content.text).toContain("KV-ASST-AB12-CD34");
  });
});
