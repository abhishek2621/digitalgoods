/**
 * ============================================================================
 * FILE: src/lib/promoCode.ts
 * PURPOSE: Product-scoped promo code helpers supporting both global (`scope: "all"`)
 *          and selected-product promos (`scope: "selected"`, `eligibleItemIds`).
 *          Used cleanly by checkout/QuickBuy preview alongside authoritative
 *          backend validation (`POST /api/payments/promo/preview`).
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, removing, or updating local offline preview promo codes in VALID_PROMOS
 *
 * DO NOT MODIFY HERE FOR:
 * - Authoritative server-side promo validation during real payment (see backend/src/lib/pricing.ts)
 * ============================================================================
 */
import { resolveCartItemPrice } from "@/lib/formatPrice";
import type { CartItem, CurrencyCode } from "@/types/store";

export interface PromoDiscount {
  code: string;
  percentOff: number;
  label: string;
  scope: "all" | "selected";
  eligibleItemIds: string[];
}

interface PreviewPromoEntry {
  code: string;
  percentOff: number;
  label: string;
  scope: "all" | "selected";
  applicableItemIds: string[];
}

// [CONFIG]: Offline preview fallback promos matching SQL migrations 002 & 005
const VALID_PROMOS: Record<string, PreviewPromoEntry> = {
  LAUNCH20: {
    code: "LAUNCH20",
    percentOff: 20,
    label: "20% Launch Offer",
    scope: "all",
    applicableItemIds: [],
  },
  CREATOR10: {
    code: "CREATOR10",
    percentOff: 10,
    label: "10% Creator Discount",
    scope: "all",
    applicableItemIds: [],
  },
  AVATAR25: {
    code: "AVATAR25",
    percentOff: 25,
    label: "25% Off Selected Avatar Kits",
    scope: "selected",
    applicableItemIds: [
      "prod-aether-vrm",
      "prod-ai-persona-kit",
      "prod-kuro-cyber-rig",
      "prod-vespera-vtuber",
    ],
  },
};

export function validatePromoCodeForItems(
  rawCode: string,
  itemIds: string[]
): { promo: PromoDiscount | null; error?: string } {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { promo: null, error: "Enter a promo code." };
  }

  const found = VALID_PROMOS[normalized];
  if (!found) {
    return {
      promo: null,
      error: `Promo code "${normalized}" is invalid or expired.`,
    };
  }

  const eligibleItemIds =
    found.scope === "all"
      ? itemIds
      : itemIds.filter((id) => found.applicableItemIds.includes(id));

  if (eligibleItemIds.length === 0) {
    return {
      promo: null,
      error: `Promo code "${found.code}" applies only to selected products and does not match your cart.`,
    };
  }

  return {
    promo: {
      code: found.code,
      percentOff: found.percentOff,
      label: found.label,
      scope: found.scope,
      eligibleItemIds,
    },
  };
}

export function isItemEligibleForPromoDiscount(
  itemId: string,
  promo: PromoDiscount | null
): boolean {
  if (!promo) return false;
  if (promo.scope === "all") return true;
  return promo.eligibleItemIds.includes(itemId);
}

/**
 * Computes discount strictly on promo-eligible items (never applying product-specific
 * promos to unrelated products in a mixed cart).
 */
export function calculateScopedPromoTotals(params: {
  items: Pick<CartItem, "itemId" | "unitPriceUsd" | "unitPriceInr">[];
  currency: CurrencyCode;
  promo: PromoDiscount | null;
}): {
  subtotal: number;
  eligibleSubtotal: number;
  discount: number;
  finalTotal: number;
} {
  const { items, currency, promo } = params;
  let subtotal = 0;
  let eligibleSubtotal = 0;

  for (const item of items) {
    const linePrice = resolveCartItemPrice(item as CartItem, currency);
    subtotal += linePrice;
    if (isItemEligibleForPromoDiscount(item.itemId, promo)) {
      eligibleSubtotal += linePrice;
    }
  }

  const discount =
    promo && eligibleSubtotal > 0
      ? Math.min(
          eligibleSubtotal,
          Math.round((eligibleSubtotal * promo.percentOff) / 100)
        )
      : 0;

  return {
    subtotal,
    eligibleSubtotal,
    discount,
    finalTotal: Math.max(0, subtotal - discount),
  };
}
