/**
 * ============================================================================
 * FILE: backend/src/lib/pricing.ts
 * PURPOSE: Authoritative server-side catalog price, license tier multiplier,
 *          promo discount, and integer minor-unit (paise/cents/yen) calculator.
 *          Frontend prices are NEVER accepted.
 * ============================================================================
 */
import { z } from "zod";

export const SupportedCurrencySchema = z.enum([
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AED",
  "SGD",
  "AUD",
  "CAD",
  "CNY",
  "JPY",
]);

export type CurrencyCode = z.infer<typeof SupportedCurrencySchema>;
export const LicenseTierSchema = z.enum(["personal", "commercial"]);
export type LicenseTier = z.infer<typeof LicenseTierSchema>;

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { usdRate: number; minorFactor: 1 | 100 }
> = {
  USD: { usdRate: 1, minorFactor: 100 },
  INR: { usdRate: 85, minorFactor: 100 },
  EUR: { usdRate: 0.92, minorFactor: 100 },
  GBP: { usdRate: 0.79, minorFactor: 100 },
  AED: { usdRate: 3.67, minorFactor: 100 },
  SGD: { usdRate: 1.35, minorFactor: 100 },
  AUD: { usdRate: 1.56, minorFactor: 100 },
  CAD: { usdRate: 1.42, minorFactor: 100 },
  CNY: { usdRate: 7.25, minorFactor: 100 },
  JPY: { usdRate: 155, minorFactor: 1 },
};

export interface CatalogItemRow {
  id: string;
  item_type: "product" | "bundle";
  slug: string;
  title: string;
  price_usd: number | string;
  price_inr: number | string;
  commercial_multiplier: number | string;
  studio_multiplier?: number | string;
  file_count_and_size: string;
  is_free: boolean;
  is_active: boolean;
}

export interface PromoCodeRow {
  code: string;
  percent_off: number;
  label: string;
  is_active: boolean;
  expires_at: string | null;
  scope?: "all" | "selected";
  applicable_item_ids?: string[] | null;
}

export interface RequestedOrderItem {
  itemId: string;
  licenseTier: LicenseTier;
}

export interface ComputedOrderLine {
  itemId: string;
  itemType: "product" | "bundle";
  slug: string;
  title: string;
  licenseTier: LicenseTier;
  fileCountAndSize: string;
  unitAmountMinor: number;
  promoEligible: boolean;
}

export interface ComputedServerOrderTotals {
  currency: CurrencyCode;
  lines: ComputedOrderLine[];
  promoCode: string | null;
  promoLabel: string | null;
  promoPercentOff: number;
  promoScope: "all" | "selected" | null;
  eligibleItemIds: string[];
  subtotalMinor: number;
  discountMinor: number;
  totalMinor: number;
}

export function resolveMajorUnitAmount(
  catalogRow: CatalogItemRow,
  currency: CurrencyCode,
  tier: LicenseTier
): number {
  const usd = Number(catalogRow.price_usd);
  const inr = Number(catalogRow.price_inr);

  if (catalogRow.is_free || (usd <= 0 && inr <= 0)) {
    return 0;
  }

  const baseMajor =
    currency === "USD"
      ? usd
      : currency === "INR"
      ? inr
      : Math.max(1, Math.round(usd * CURRENCY_CONFIG[currency].usdRate));

  if (tier === "commercial") {
    return Math.round(baseMajor * Number(catalogRow.commercial_multiplier));
  }
  return Math.round(baseMajor);
}

export function toMinorUnits(majorAmount: number, currency: CurrencyCode): number {
  return Math.max(0, Math.round(majorAmount * CURRENCY_CONFIG[currency].minorFactor));
}

export function isPromoRowUsable(
  promo: PromoCodeRow | null,
  now = Date.now()
): promo is PromoCodeRow {
  if (!promo || !promo.is_active) return false;
  if (promo.expires_at) {
    const expMs = new Date(promo.expires_at).getTime();
    if (Number.isNaN(expMs) || expMs <= now) {
      return false;
    }
  }
  return promo.percent_off > 0 && promo.percent_off <= 90;
}

export function isItemEligibleForPromo(
  itemId: string,
  promo: PromoCodeRow
): boolean {
  if ((promo.scope ?? "all") === "all") return true;
  if (!Array.isArray(promo.applicable_item_ids)) return false;
  return promo.applicable_item_ids.includes(itemId);
}

/**
 * Computes authoritative line items and integer totals purely from DB rows.
 * Rejects duplicate items, missing/inactive SKUs, and scoped promo mismatches.
 */
export function computeAuthoritativeOrderTotals(params: {
  catalogMap: Map<string, CatalogItemRow>;
  requestedItems: RequestedOrderItem[];
  currency: CurrencyCode;
  promo: PromoCodeRow | null;
}): ComputedServerOrderTotals {
  const { catalogMap, requestedItems, currency, promo } = params;

  if (requestedItems.length === 0 || requestedItems.length > 25) {
    throw new Error("Order must contain between 1 and 25 valid items.");
  }

  const usablePromo = isPromoRowUsable(promo) ? promo : null;
  const seenKeys = new Set<string>();
  const lines: ComputedOrderLine[] = [];
  let subtotalMinor = 0;
  let eligibleSubtotalMinor = 0;
  const eligibleItemIds: string[] = [];

  for (const req of requestedItems) {
    const dedupeKey = `${req.itemId}:${req.licenseTier}`;
    if (seenKeys.has(dedupeKey)) {
      throw new Error(`Duplicate item in order: ${req.itemId}`);
    }
    seenKeys.add(dedupeKey);

    const row = catalogMap.get(req.itemId);
    if (!row || !row.is_active) {
      throw new Error(`Catalog item not found or unavailable: ${req.itemId}`);
    }

    const major = resolveMajorUnitAmount(row, currency, req.licenseTier);
    const unitAmountMinor = toMinorUnits(major, currency);
    subtotalMinor += unitAmountMinor;

    const promoEligible = usablePromo
      ? isItemEligibleForPromo(row.id, usablePromo)
      : false;
    if (promoEligible) {
      eligibleSubtotalMinor += unitAmountMinor;
      eligibleItemIds.push(row.id);
    }

    lines.push({
      itemId: row.id,
      itemType: row.item_type,
      slug: row.slug,
      title: row.title,
      licenseTier: req.licenseTier,
      fileCountAndSize: row.file_count_and_size,
      unitAmountMinor,
      promoEligible,
    });
  }

  if (usablePromo && eligibleItemIds.length === 0) {
    throw new Error(
      `Promo code "${usablePromo.code}" applies only to selected products and does not match your cart.`
    );
  }

  const discountMinor = usablePromo
    ? Math.min(
        eligibleSubtotalMinor,
        Math.round((eligibleSubtotalMinor * usablePromo.percent_off) / 100)
      )
    : 0;
  const totalMinor = Math.max(0, subtotalMinor - discountMinor);

  return {
    currency,
    lines,
    promoCode: usablePromo ? usablePromo.code : null,
    promoLabel: usablePromo ? usablePromo.label : null,
    promoPercentOff: usablePromo ? usablePromo.percent_off : 0,
    promoScope: usablePromo ? (usablePromo.scope ?? "all") : null,
    eligibleItemIds,
    subtotalMinor,
    discountMinor,
    totalMinor,
  };
}
