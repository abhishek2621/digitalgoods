/**
 * ============================================================================
 * FILE: src/services/checkoutService.ts
 * PURPOSE: Unified storefront checkout service that runs server-authoritative
 *          Razorpay order creation (`POST /api/payments/razorpay/create-order`),
 *          opens Razorpay Standard Checkout JS popup, verifies signatures on
 *          the server (`POST /api/payments/razorpay/verify`), handles server-side
 *          freebie unlocks, and syncs DB-backed buyer licenses.
 *          Falls back to local preview simulation ONLY when backend/Razorpay/DB
 *          env keys are not yet configured in local development.
 *
 * MODIFY THIS FILE WHEN:
 * - Customizing Razorpay popup branding, prefill fields, or error handling
 * - Updating license sync response parsing
 *
 * DO NOT MODIFY HERE FOR:
 * - Promo discount preview UI helpers (see src/lib/promoCode.ts)
 * - Generating 5-minute signed download URLs (see src/services/downloadService.ts)
 * ============================================================================
 */
"use client";

import { BRAND_CONFIG } from "@/config/brand";
import { validatePromoCodeForItems, type PromoDiscount } from "@/lib/promoCode";
import type { CartItem, CurrencyCode, PurchasedLicenseItem } from "@/types/store";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    method?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (err: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

export interface SimulatedCheckoutInput {
  email: string;
  currency: CurrencyCode;
  items: CartItem[];
}

export class CheckoutApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export class CheckoutCancelledError extends Error {
  constructor(message = "Payment window closed.") {
    super(message);
  }
}

// [CONFIG]: License key format template (`KV-BNDL-...` / `KV-ASST-...`) for offline local preview only
function generateLicenseKey(prefix: string): string {
  const segment = () =>
    Math.random().toString(36).substring(2, 6).toUpperCase();
  return `KV-${prefix}-${segment()}-${segment()}`;
}

export interface BackendCreateOrderResponse {
  mode: "razorpay" | "free_unlocked";
  orderCode: string;
  razorpayOrderId?: string;
  keyId?: string;
  amountMinor?: number;
  subtotalMinor?: number;
  discountMinor?: number;
  totalMinor?: number;
  currency: CurrencyCode;
}

/**
 * Creates a server-authoritative Razorpay order (client only sends item IDs,
 * license tiers, currency, and optional promo code — server reads real DB prices).
 */
export async function createBackendRazorpayOrder(input: {
  items: Pick<CartItem, "itemId" | "licenseTier">[];
  currency: CurrencyCode;
  promoCode?: string;
  buyerEmail?: string;
}): Promise<BackendCreateOrderResponse> {
  let res: Response;
  try {
    res = await fetch("/api/payments/razorpay/create-order", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new CheckoutApiError(
      "Payment backend server is offline.",
      503,
      "BACKEND_OFFLINE"
    );
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  } & BackendCreateOrderResponse;

  if (!res.ok) {
    throw new CheckoutApiError(
      data.error ?? "Unable to initialize Razorpay order.",
      res.status,
      data.code
    );
  }
  return data;
}

/**
 * Verifies Razorpay Standard Checkout completion signature via backend + Razorpay API.
 */
export async function verifyBackendRazorpayPayment(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ verified: boolean; orderCode: string }> {
  const res = await fetch("/api/payments/razorpay/verify", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    verified?: boolean;
    orderCode?: string;
  };
  if (!res.ok || !data.verified || !data.orderCode) {
    throw new CheckoutApiError(
      data.error ?? "Payment signature verification failed.",
      res.status,
      data.code
    );
  }
  return { verified: true, orderCode: data.orderCode };
}

/**
 * Validates promo code against DB (`POST /api/payments/promo/preview`) so
 * product-scoped discounts and eligibility match server checkout math 1:1.
 * Falls back to local scoped preview ONLY when backend/DB is unconfigured/offline.
 */
export async function previewPromoCodeOnServer(input: {
  promoCode: string;
  currency: CurrencyCode;
  items: Pick<CartItem, "itemId" | "licenseTier">[];
}): Promise<PromoDiscount> {
  const cleanCode = input.promoCode.trim().toUpperCase();
  if (!cleanCode) {
    throw new Error("Enter a promo code.");
  }

  let res: Response | null = null;
  try {
    res = await fetch("/api/payments/promo/preview", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        promoCode: cleanCode,
        currency: input.currency,
        items: input.items,
      }),
    });
  } catch {
    res = null;
  }

  if (res && res.ok) {
    const data = (await res.json()) as {
      code: string;
      percentOff: number;
      label: string;
      scope: "all" | "selected";
      eligibleItemIds: string[];
    };
    return {
      code: data.code,
      percentOff: data.percentOff,
      label: data.label,
      scope: data.scope ?? "all",
      eligibleItemIds: data.eligibleItemIds ?? [],
    };
  }

  if (res && !res.ok && res.status !== 503) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error ?? "Invalid or ineligible promo code.");
  }

  // Never allow client-side promo code fallback in production
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Unable to verify promo code right now. Please try again shortly."
    );
  }

  // Offline / unconfigured preview fallback (local development only)
  const fallback = validatePromoCodeForItems(
    cleanCode,
    input.items.map((i) => i.itemId)
  );
  if (!fallback.promo) {
    throw new Error(fallback.error ?? "Invalid or ineligible promo code.");
  }
  return fallback.promo;
}

export interface BackendLicensesResult {
  dbConfigured: boolean;
  licenses: PurchasedLicenseItem[];
}

/**
 * Fetches buyer-owned commercial/personal licenses unlocked by verified payments.
 */
export async function fetchOwnedBackendLicensesWithStatus(): Promise<BackendLicensesResult> {
  try {
    const res = await fetch("/api/payments/licenses", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      return { dbConfigured: false, licenses: [] };
    }
    const data = (await res.json().catch(() => ({}))) as {
      dbConfigured?: boolean;
      licenses?: PurchasedLicenseItem[];
    };
    return {
      dbConfigured: Boolean(data.dbConfigured),
      licenses: data.licenses ?? [],
    };
  } catch {
    return { dbConfigured: false, licenses: [] };
  }
}

export async function fetchOwnedBackendLicenses(): Promise<
  PurchasedLicenseItem[]
> {
  const res = await fetchOwnedBackendLicensesWithStatus();
  return res.licenses;
}

let razorpayScriptPromise: Promise<void> | null = null;

/**
 * Lazily loads Razorpay Standard Checkout JS SDK in the browser once.
 */
export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay checkout requires a browser."));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => {
          razorpayScriptPromise = null;
          reject(new Error("Failed to load Razorpay checkout SDK."));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error("Failed to load Razorpay checkout SDK."));
    };
    document.head.appendChild(script);
  });

  return razorpayScriptPromise;
}

export interface ExecuteCheckoutInput {
  items: CartItem[];
  currency: CurrencyCode;
  buyerEmail: string;
  buyerName?: string;
  promoCode?: string;
  preferredMethod?: "card" | "upi" | "netbanking";
}

export interface ExecuteCheckoutResult {
  mode: "backend_razorpay" | "backend_free" | "preview_simulated";
  orderCode: string;
  licenses: PurchasedLicenseItem[];
  syncFromBackend: boolean;
}

function isPreviewFallbackAllowed(err: unknown): boolean {
  // Never generate fake orders or fake license keys in production
  if (process.env.NODE_ENV === "production") return false;
  if (!(err instanceof CheckoutApiError)) return false;
  return (
    err.status === 503 &&
    (err.code === "BACKEND_OFFLINE" ||
      err.code === "AUTH_NOT_CONFIGURED" ||
      err.code === "PAYMENTS_NOT_CONFIGURED")
  );
}

/**
 * Executes the full checkout flow against `backend/`:
 * 1. Creates server-authoritative order (reads real DB prices).
 * 2. If server total is 0, fulfills free unlock immediately.
 * 3. Otherwise opens Razorpay Standard Checkout popup & verifies HMAC signature.
 * 4. Returns fresh DB-verified licenses (or clean preview fallback when keys are unconfigured).
 */
export async function executeStoreCheckout(
  input: ExecuteCheckoutInput
): Promise<ExecuteCheckoutResult> {
  try {
    const order = await createBackendRazorpayOrder({
      items: input.items.map((item) => ({
        itemId: item.itemId,
        licenseTier: item.licenseTier,
      })),
      currency: input.currency,
      promoCode: input.promoCode?.trim() || undefined,
      buyerEmail: input.buyerEmail,
    });

    if (order.mode === "free_unlocked") {
      const dbResult = await fetchOwnedBackendLicensesWithStatus();
      const matched = dbResult.licenses.filter(
        (lic) => lic.orderId === order.orderCode
      );
      return {
        mode: "backend_free",
        orderCode: order.orderCode,
        licenses: matched.length > 0 ? matched : dbResult.licenses,
        syncFromBackend: dbResult.dbConfigured,
      };
    }

    if (!order.keyId || !order.razorpayOrderId || order.amountMinor == null) {
      throw new Error("Incomplete Razorpay order parameters received.");
    }

    await loadRazorpayCheckoutScript();
    if (!window.Razorpay) {
      throw new Error("Razorpay Checkout failed to initialize.");
    }

    const rzpResponse = await new Promise<RazorpaySuccessResponse>(
      (resolve, reject) => {
        const instance = new window.Razorpay!({
          key: order.keyId!,
          amount: order.amountMinor!,
          currency: order.currency,
          name: BRAND_CONFIG.name,
          description:
            input.items.length === 1
              ? input.items[0].title
              : `${input.items.length} digital asset licenses`,
          order_id: order.razorpayOrderId!,
          prefill: {
            name: input.buyerName || undefined,
            email: input.buyerEmail || undefined,
            method: input.preferredMethod,
          },
          theme: {
            color: "#e6c27a",
          },
          modal: {
            ondismiss: () => reject(new CheckoutCancelledError()),
          },
          handler: (response) => resolve(response),
        });

        instance.on("payment.failed", (failure) => {
          reject(
            new Error(
              failure?.error?.description ??
                "Razorpay payment failed. Please try again."
            )
          );
        });

        instance.open();
      }
    );

    const verification = await verifyBackendRazorpayPayment({
      razorpayOrderId: rzpResponse.razorpay_order_id,
      razorpayPaymentId: rzpResponse.razorpay_payment_id,
      razorpaySignature: rzpResponse.razorpay_signature,
    });

    const dbResult = await fetchOwnedBackendLicensesWithStatus();
    const matched = dbResult.licenses.filter(
      (lic) => lic.orderId === verification.orderCode
    );

    return {
      mode: "backend_razorpay",
      orderCode: verification.orderCode,
      licenses: matched.length > 0 ? matched : dbResult.licenses,
      syncFromBackend: dbResult.dbConfigured,
    };
  } catch (err) {
    if (err instanceof CheckoutCancelledError) {
      throw err;
    }

    if (isPreviewFallbackAllowed(err)) {
      const simulated = simulateOrderCheckout({
        email: input.buyerEmail,
        currency: input.currency,
        items: input.items,
      });
      return {
        mode: "preview_simulated",
        orderCode: simulated[0]?.orderId ?? "ORD-PREVIEW",
        licenses: simulated,
        syncFromBackend: false,
      };
    }

    throw err;
  }
}

// [CONFIG]: Preview-only fallback while Razorpay/Supabase keys are unconfigured in local dev
/**
 * Simulates a verified order unlock in frontend-only mode.
 */
export function simulateOrderCheckout(
  input: SimulatedCheckoutInput
): PurchasedLicenseItem[] {
  const orderId = `ORD-${Date.now().toString(36).toUpperCase()}`;
  const purchasedAt = new Date().toISOString();

  return input.items.map((item) => ({
    orderId,
    purchasedAt,
    itemId: item.itemId,
    itemType: item.itemType,
    slug: item.slug,
    title: item.title,
    licenseTier: item.licenseTier,
    licenseKey: generateLicenseKey(
      item.itemType === "bundle" ? "BNDL" : "ASST"
    ),
    fileCountAndSize: "Verified Digital Archive",
    downloadsUsed: 0,
    maxDownloads: 5,
  }));
}
