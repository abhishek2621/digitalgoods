/**
 * ============================================================================
 * FILE: src/context/CurrencyContext.tsx
 * PURPOSE: Manages the buyer's active display currency (e.g., USD, INR, EUR),
 *          persists preference in localStorage, and exposes price formatters.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the localStorage key or currency switching/toggle behavior
 * - Exposing additional currency metadata helpers to storefront components
 *
 * DO NOT MODIFY HERE FOR:
 * - Adding, removing, or editing supported currencies — edit src/config/currency.ts
 * - Changing tier price calculation or locale formatting — edit src/lib/formatPrice.ts
 * ============================================================================
 */
"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import {
  CURRENCY_LIST,
  DEFAULT_CURRENCY,
  isSupportedCurrency,
  SUPPORTED_CURRENCIES,
  type CurrencyMeta,
} from "@/config/currency";
import { formatPrice, resolveTierPrice } from "@/lib/formatPrice";
import { useLocalStorageState } from "@/lib/useLocalStorageState";
import type { CurrencyCode, LicenseTier, ProductPricing } from "@/types/store";

interface CurrencyContextValue {
  currency: CurrencyCode;
  currencyMeta: CurrencyMeta;
  setCurrency: (code: CurrencyCode) => void;
  toggleCurrency: () => void;
  format: (amount: number) => string;
  formatProductPrice: (pricing: ProductPricing, tier?: LicenseTier) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  // [CONFIG]: localStorage persistence key for the buyer's selected currency code
  const [rawCurrency, setRawCurrency] = useLocalStorageState<CurrencyCode>(
    "kv_currency",
    DEFAULT_CURRENCY
  );

  const currency: CurrencyCode = isSupportedCurrency(rawCurrency)
    ? rawCurrency
    : DEFAULT_CURRENCY;

  const setCurrency = useCallback(
    (code: CurrencyCode) => {
      if (isSupportedCurrency(code)) {
        setRawCurrency(code);
      }
    },
    [setRawCurrency]
  );

  const toggleCurrency = useCallback(() => {
    setRawCurrency((prev) => {
      const idx = CURRENCY_LIST.findIndex((c) => c.code === prev);
      const next = CURRENCY_LIST[(idx + 1) % CURRENCY_LIST.length];
      return next?.code ?? DEFAULT_CURRENCY;
    });
  }, [setRawCurrency]);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      currencyMeta: SUPPORTED_CURRENCIES[currency],
      setCurrency,
      toggleCurrency,
      format: (amount: number) => formatPrice(amount, currency),
      formatProductPrice: (
        pricing: ProductPricing,
        tier: LicenseTier = "personal"
      ) => formatPrice(resolveTierPrice(pricing, currency, tier), currency),
    }),
    [currency, setCurrency, toggleCurrency]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within CurrencyProvider");
  }
  return ctx;
}
