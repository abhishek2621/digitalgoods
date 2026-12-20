/**
 * ============================================================================
 * FILE: backend/src/lib/razorpay.ts
 * PURPOSE: Server-to-server Razorpay REST API client, constant-time HMAC-SHA256
 *          webhook/checkout signature verification, and CSPRNG license keys.
 * ============================================================================
 */
import crypto from "node:crypto";
import type { BackendEnv } from "../config/env.js";

export interface RazorpayOrderEntity {
  id: string;
  entity: "order";
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface RazorpayPaymentEntity {
  id: string;
  entity: "payment";
  amount: number;
  currency: string;
  status: string;
  order_id: string | null;
  captured?: boolean;
}

function constantTimeHexEqual(aHex: string, bHex: string): boolean {
  if (!/^[a-f0-9]+$/i.test(aHex) || !/^[a-f0-9]+$/i.test(bHex)) {
    return false;
  }
  const a = Buffer.from(aHex.toLowerCase(), "hex");
  const b = Buffer.from(bHex.toLowerCase(), "hex");
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies the raw webhook HTTP payload HMAC-SHA256 signature sent by Razorpay
 * in `x-razorpay-signature`. Must receive the exact raw unparsed UTF-8 body.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  return constantTimeHexEqual(signatureHeader.trim(), expected);
}

/**
 * Verifies Razorpay Standard Checkout popup signature (`order_id + "|" + payment_id`).
 */
export function verifyRazorpayCheckoutSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  keySecret: string
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !signature || !keySecret) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`, "utf8")
    .digest("hex");
  return constantTimeHexEqual(signature.trim(), expected);
}

/**
 * Generates a high-entropy cryptographic commercial license key (`KV-ASST-XXXX-YYYY`).
 */
export function generateCryptographicLicenseKey(
  itemType: "product" | "bundle"
): string {
  const prefix = itemType === "bundle" ? "BNDL" : "ASST";
  const hex = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `KV-${prefix}-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

function getRazorpayBasicAuth(env: BackendEnv): string {
  return `Basic ${Buffer.from(
    `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`,
    "utf8"
  ).toString("base64")}`;
}

export async function createRazorpayOrder(
  env: BackendEnv,
  params: {
    amountMinor: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
  }
): Promise<RazorpayOrderEntity> {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: getRazorpayBasicAuth(env),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountMinor,
      currency: params.currency,
      receipt: params.receipt,
      notes: params.notes,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Razorpay order creation failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as RazorpayOrderEntity;
}

export async function fetchRazorpayPayment(
  env: BackendEnv,
  paymentId: string
): Promise<RazorpayPaymentEntity> {
  const safeId = encodeURIComponent(paymentId);
  const res = await fetch(`https://api.razorpay.com/v1/payments/${safeId}`, {
    method: "GET",
    headers: {
      Authorization: getRazorpayBasicAuth(env),
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`Razorpay payment lookup failed (${res.status})`);
  }

  return (await res.json()) as RazorpayPaymentEntity;
}
