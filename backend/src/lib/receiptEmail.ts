/**
 * ============================================================================
 * FILE: backend/src/lib/receiptEmail.ts
 * PURPOSE: Builds and dispatches automatic transactional order confirmation &
 *          license key receipt emails via Resend REST API once payment/unlock
 *          succeeds. Never throws on missing key or transient email failure.
 * ============================================================================
 */
import type { BackendEnv } from "../config/env.js";

export interface ReceiptEmailLineItem {
  title: string;
  licenseTier: "personal" | "commercial";
  licenseKey: string;
  fileCountAndSize: string;
}

export interface ReceiptEmailInput {
  toEmail: string;
  orderCode: string;
  currency: string;
  totalMinor: number;
  discountMinor: number;
  promoCode?: string | null;
  purchasedAtIso: string;
  libraryUrl: string;
  items: ReceiptEmailLineItem[];
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatReceiptMoney(minor: number, currency: string): string {
  if (minor <= 0) return "Free";
  const factor = currency.toUpperCase() === "JPY" ? 1 : 100;
  const major = minor / factor;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: factor === 1 ? 0 : 2,
    }).format(major);
  } catch {
    return `${major} ${currency.toUpperCase()}`;
  }
}

export function buildOrderReceiptEmailContent(input: ReceiptEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const formattedTotal = formatReceiptMoney(input.totalMinor, input.currency);
  const subject = `Your DigitalGoods Order Receipt (${input.orderCode})`;

  const itemRowsHtml = input.items
    .map(
      (item) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #2b2a27;">
          <div style="font-size:14px;font-weight:600;color:#f4f2ed;">${escapeHtml(item.title)}</div>
          <div style="font-size:12px;color:#aba59b;margin-top:3px;">
            ${item.licenseTier.toUpperCase()} LICENSE · ${escapeHtml(item.fileCountAndSize)}
          </div>
          <div style="font-family:monospace;font-size:12px;color:#e6c27a;margin-top:6px;">
            License Key: ${escapeHtml(item.licenseKey)}
          </div>
        </td>
      </tr>`
    )
    .join("");

  const discountLineHtml =
    input.discountMinor > 0
      ? `<p style="margin:6px 0 0;font-size:12px;color:#4ade80;">Promo Applied (${escapeHtml(
          input.promoCode ?? "DISCOUNT"
        )}): -${escapeHtml(
          formatReceiptMoney(input.discountMinor, input.currency)
        )}</p>`
      : "";

  const html = `
  <div style="background:#161615;color:#f4f2ed;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:32px 16px;">
    <div style="max-width:560px;margin:0 auto;background:#201f1d;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:28px;">
      <p style="margin:0;font-family:monospace;font-size:11px;letter-spacing:1.2px;color:#aba59b;text-transform:uppercase;">
        ORDER RECEIPT · ${escapeHtml(input.orderCode)}
      </p>
      <h1 style="margin:8px 0 6px;font-size:24px;font-weight:600;color:#f4f2ed;">
        Thank you for your order
      </h1>
      <p style="margin:0 0 20px;font-size:13px;color:#aba59b;line-height:1.5;">
        Your digital archive and license key(s) are unlocked in your account. You can re-download your files up to 5 times anytime.
      </p>

      <table style="width:100%;border-collapse:collapse;">
        ${itemRowsHtml}
      </table>

      <div style="margin-top:18px;padding:14px;border-radius:12px;background:#161615;">
        <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:600;color:#f4f2ed;">
          <span>Total Paid (${escapeHtml(input.currency)})</span>
          <span style="margin-left:12px;">${escapeHtml(formattedTotal)}</span>
        </div>
        ${discountLineHtml}
      </div>

      <div style="margin-top:22px;text-align:center;">
        <a href="${escapeHtml(
          input.libraryUrl
        )}" style="display:inline-block;background:#f4f2ed;color:#161615;text-decoration:none;font-size:13px;font-weight:600;padding:12px 24px;border-radius:999px;">
          Open My Downloads &amp; Licenses
        </a>
      </div>
    </div>
  </div>`;

  const textLines = [
    `DigitalGoods Order Receipt (${input.orderCode})`,
    `Date: ${input.purchasedAtIso}`,
    `Total Paid: ${formattedTotal} (${input.currency})`,
    ...(input.discountMinor > 0
      ? [
          `Promo (${input.promoCode ?? "DISCOUNT"}): -${formatReceiptMoney(
            input.discountMinor,
            input.currency
          )}`,
        ]
      : []),
    "",
    "Unlocked Items & License Keys:",
    ...input.items.map(
      (item) =>
        `- ${item.title} [${item.licenseTier.toUpperCase()}] | Key: ${item.licenseKey} (${item.fileCountAndSize})`
    ),
    "",
    `Download your files anytime: ${input.libraryUrl}`,
  ];

  return {
    subject,
    html,
    text: textLines.join("\n"),
  };
}

export async function sendAutomaticOrderReceiptEmail(
  env: BackendEnv,
  input: ReceiptEmailInput
): Promise<{ sent: boolean; skippedReason?: string }> {
  if (!input.toEmail || !input.toEmail.includes("@")) {
    return { sent: false, skippedReason: "no_recipient_email" };
  }

  if (!env.RESEND_API_KEY) {
    return { sent: false, skippedReason: "resend_not_configured" };
  }

  const content = buildOrderReceiptEmailContent(input);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.RECEIPT_FROM_EMAIL,
        to: [input.toEmail],
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      return { sent: false, skippedReason: `resend_http_${res.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, skippedReason: "resend_network_error" };
  }
}
