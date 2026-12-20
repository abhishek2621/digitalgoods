/**
 * ============================================================================
 * FILE: src/components/layout/CurrencySelector.tsx
 * PURPOSE: Dropdown selector allowing buyers to switch storefront display and
 *          checkout currency across supported Razorpay global currencies.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the dropdown UI, button variants ("navbar" vs "pill"), or menu layout
 * - Updating the currency menu header label or item row formatting
 *
 * DO NOT MODIFY HERE FOR:
 * - Supported currencies, symbols, or conversion rates (see src/config/currency.ts)
 * - Global currency state persistence (see src/context/CurrencyContext.tsx)
 * ============================================================================
 */

"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { CURRENCY_LIST } from "@/config/currency";
import { useCurrency } from "@/context/CurrencyContext";
import { cn } from "@/lib/cn";
import { useEscapeKey } from "@/lib/useEscapeKey";

interface CurrencySelectorProps {
  variant?: "navbar" | "pill";
  direction?: "down" | "up";
}

export function CurrencySelector({
  variant = "navbar",
  direction = "down",
}: CurrencySelectorProps) {
  const { currency, currencyMeta, setCurrency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEscapeKey(isOpen, () => setIsOpen(false));

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isOpen]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Select currency"
        className={cn(
          "apple-press inline-flex shrink-0 items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-full font-mono text-[10px] sm:text-[11px] font-medium cursor-pointer",
          variant === "navbar"
            ? "h-8 px-2 sm:px-2.5 text-text-primary hover:bg-surface-hover"
            : "h-9 border border-[var(--border-subtle)] bg-surface px-3.5 text-text-primary hover:border-[var(--border-hover)]"
        )}
      >
        <Globe className="h-3 w-3 text-text-muted hidden sm:inline shrink-0" />
        <span className="whitespace-nowrap">
          {currencyMeta.symbol} {currency}
        </span>
        <ChevronDown
          className={cn(
            "h-3 w-3 text-text-muted shrink-0 transition-transform duration-200",
            direction === "up"
              ? isOpen
                ? "rotate-0"
                : "rotate-180"
              : isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div
          className={cn(
            "animate-fade-up glass-panel absolute right-0 w-60 rounded-2xl bg-[var(--bg-glass-strong)] p-1.5 z-50 shadow-2xl",
            direction === "up" ? "bottom-full mb-2" : "mt-2"
          )}
        >
          <p className="px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-text-muted">
            Razorpay Global Currencies
          </p>
          <div className="max-h-64 overflow-y-auto no-scrollbar space-y-0.5">
            {CURRENCY_LIST.map((item) => {
              const selected = item.code === currency;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    setCurrency(item.code);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs cursor-pointer transition-colors",
                    selected
                      ? "bg-surface-elevated text-text-primary font-medium"
                      : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
                  )}
                >
                  <div>
                    <p className="font-mono text-xs">{item.label}</p>
                    <p className="text-[10px] text-text-muted">
                      {item.razorpayNote}
                    </p>
                  </div>
                  {selected && (
                    <Check className="h-3.5 w-3.5 text-accent-warm shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
