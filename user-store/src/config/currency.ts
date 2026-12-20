/**
 * ============================================================================
 * FILE: src/config/currency.ts
 * PURPOSE: Defines supported storefront currencies, display locales, static
 *          USD exchange rates, and Razorpay payment rail notes.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the default storefront currency (DEFAULT_CURRENCY)
 * - Adding/removing supported currencies or updating static USD FX multipliers
 *
 * DO NOT MODIFY HERE FOR:
 * - Price formatting or license tier multiplier math (see src/lib/formatPrice.ts)
 * - Adding new CurrencyCode union members without updating types (see src/types/store.ts)
 * ============================================================================
 */
import type { CurrencyCode } from "@/types/store";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  label: string;
  usdRate: number;
  razorpayNote: string;
}

// [CONFIG]: Initial currency used before a user picks another option or restores localStorage
export const DEFAULT_CURRENCY: CurrencyCode = "USD";

// [CONFIG]: Currency catalog keyed by ISO code; `usdRate` converts base USD prices (INR uses explicit `inr` prices)
export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: {
    code: "USD",
    symbol: "$",
    locale: "en-US",
    label: "USD ($)",
    usdRate: 1,
    razorpayNote: "Global Cards",
  },
  INR: {
    code: "INR",
    symbol: "₹",
    locale: "en-IN",
    label: "INR (₹)",
    usdRate: 85,
    razorpayNote: "UPI, Cards & Netbanking",
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    locale: "de-DE",
    label: "EUR (€)",
    usdRate: 0.92,
    razorpayNote: "International Cards",
  },
  GBP: {
    code: "GBP",
    symbol: "£",
    locale: "en-GB",
    label: "GBP (£)",
    usdRate: 0.79,
    razorpayNote: "International Cards",
  },
  AED: {
    code: "AED",
    symbol: "د.إ",
    locale: "en-AE",
    label: "AED (د.إ)",
    usdRate: 3.67,
    razorpayNote: "International Cards",
  },
  SGD: {
    code: "SGD",
    symbol: "S$",
    locale: "en-SG",
    label: "SGD (S$)",
    usdRate: 1.35,
    razorpayNote: "International Cards",
  },
  AUD: {
    code: "AUD",
    symbol: "A$",
    locale: "en-AU",
    label: "AUD (A$)",
    usdRate: 1.56,
    razorpayNote: "International Cards",
  },
  CAD: {
    code: "CAD",
    symbol: "C$",
    locale: "en-CA",
    label: "CAD (C$)",
    usdRate: 1.4,
    razorpayNote: "International Cards",
  },
  CNY: {
    code: "CNY",
    symbol: "¥",
    locale: "zh-CN",
    label: "CNY (¥)",
    usdRate: 7.25,
    razorpayNote: "International Cards",
  },
  JPY: {
    code: "JPY",
    symbol: "¥",
    locale: "ja-JP",
    label: "JPY (¥)",
    usdRate: 152,
    razorpayNote: "International Cards",
  },
};

export const CURRENCY_LIST: CurrencyMeta[] = Object.values(SUPPORTED_CURRENCIES);

export function isSupportedCurrency(value: unknown): value is CurrencyCode {
  return typeof value === "string" && value in SUPPORTED_CURRENCIES;
}
