/**
 * ============================================================================
 * FILE: src/components/product-detail/ProductSpecGrid.tsx
 * PURPOSE: Renders the responsive 2x3 product specification summary grid
 *          (License, Files, Updated, Price, Compatibility, Delivery) with an
 *          optional interactive Buy Now pill trigger on the Price cell.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, reordering, or renaming specification labels and icons in the grid
 * - Changing the clickable Price pill button appearance or aria-label
 *
 * DO NOT MODIFY HERE FOR:
 * - Currency formatting or tier price resolution — see CurrencyContext.tsx / formatPrice.ts
 * - Handling the Buy Now click action itself — see ProductDetailClient.tsx
 * ============================================================================
 */
"use client";

import {
  Calendar,
  CircleDollarSign,
  FileArchive,
  Laptop,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import type { LicenseTier, Product } from "@/types/store";

interface ProductSpecGridProps {
  product: Product;
  selectedTier: LicenseTier;
  onPriceClick?: () => void;
}

export function ProductSpecGrid({
  product,
  selectedTier,
  onPriceClick,
}: ProductSpecGridProps) {
  const { formatProductPrice } = useCurrency();

  // [CONFIG]: Spec grid rows, icons, and uppercase labels displayed under the hero slider
  const items = [
    {
      icon: ShieldCheck,
      label: "LICENSE",
      value: product.specs.licenseSummary,
    },
    {
      icon: FileArchive,
      label: "FILES",
      value: product.specs.fileCountAndSize,
    },
    {
      icon: Calendar,
      label: "UPDATED",
      value: product.specs.updatedAt,
    },
    {
      icon: CircleDollarSign,
      label: "PRICE",
      value: formatProductPrice(product.pricing, selectedTier),
    },
    {
      icon: Laptop,
      label: "COMPATIBILITY",
      value: product.specs.compatibility,
    },
    {
      icon: Zap,
      label: "DELIVERY",
      value: product.specs.deliveryMethod,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 border-y border-[var(--border-subtle)] py-6">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-surface text-text-muted">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                {item.label}
              </p>
              {/* [CONFIG]: Clickable Buy Now price pill trigger when onPriceClick callback is supplied */}
              {item.label === "PRICE" && onPriceClick ? (
                <button
                  type="button"
                  onClick={onPriceClick}
                  title="Buy Now"
                  aria-label={`Buy ${product.title} now for ${item.value}`}
                  className="apple-press mt-0.5 inline-flex items-center rounded-full border border-accent-warm/45 bg-accent-warm/15 px-3 py-0.5 font-mono text-base sm:text-lg font-bold text-accent-warm leading-snug transition-colors hover:border-accent-warm hover:bg-accent-warm hover:text-[#161615] cursor-pointer"
                >
                  {item.value}
                </button>
              ) : (
                <p
                  className={
                    item.label === "PRICE"
                      ? "font-mono text-base sm:text-lg font-bold text-accent-warm leading-snug"
                      : "text-xs sm:text-sm font-medium text-text-primary leading-snug"
                  }
                >
                  {item.value}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
