/**
 * ============================================================================
 * FILE: src/lib/formatPrice.ts
 * PURPOSE: Currency conversion, localized price formatting, license-tier
 *          multiplier resolution, and budget-filter threshold helpers.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting default Studio tier fallback multiplier, rounding rules, or budget threshold
 * - Changing how "Free" or decimal currency formatting behaves
 *
 * DO NOT MODIFY HERE FOR:
 * - Supported currencies or USD exchange rates (see src/config/currency.ts)
 * - Promo discount percentage rules (see src/lib/promoCode.ts)
 * ============================================================================
 */
import { SUPPORTED_CURRENCIES } from "@/config/currency";
import type {
  CartItem,
  CurrencyCode,
  LicenseTier,
  ProductPricing,
} from "@/types/store";

/**
 * Formats an explicit amount in any Razorpay-supported currency cleanly.
 */
export function formatPrice(amount: number, currency: CurrencyCode): string {
  if (amount <= 0) {
    return "Free";
  }

  const meta = SUPPORTED_CURRENCIES[currency];
  return new Intl.NumberFormat(meta.locale, {
    style: "currency",
    currency: meta.code,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Converts explicit USD/INR base pricing into any supported global currency.
 */
export function convertBaseAmount(
  usdAmount: number,
  inrAmount: number,
  currency: CurrencyCode
): number {
  if (usdAmount <= 0 && inrAmount <= 0) return 0;
  if (currency === "USD") return usdAmount;
  if (currency === "INR") return inrAmount;
  return Math.max(1, Math.round(usdAmount * SUPPORTED_CURRENCIES[currency].usdRate));
}

/**
 * Resolves the price in the active currency for a given license tier.
 */
export function resolveTierPrice(
  pricing: ProductPricing,
  currency: CurrencyCode,
  tier: LicenseTier = "personal"
): number {
  const base = convertBaseAmount(pricing.usd, pricing.inr, currency);
  if (base <= 0) return 0;

  if (tier === "commercial") {
    return Math.round(base * pricing.commercialMultiplier);
  }
  return base;
}

/**
 * Resolves a cart item's unit price in the active currency.
 */
export function resolveCartItemPrice(
  item: CartItem,
  currency: CurrencyCode
): number {
  return convertBaseAmount(item.unitPriceUsd, item.unitPriceInr, currency);
}

/**
 * Budget filter threshold in the active currency (~$25 / ₹2,000 equivalent).
 */
export function getBudgetThreshold(currency: CurrencyCode): number {
  // [CONFIG]: Budget-vs-Premium price filter cutoff ($25 USD / ₹2,000 INR baseline)
  return convertBaseAmount(25, 2000, currency);
}
