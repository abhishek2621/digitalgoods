/**
 * ============================================================================
 * FILE: src/components/product-detail/StickyPurchaseRail.tsx
 * PURPOSE: Right-hand sticky sidebar rendering the license tier selector,
 *          price summary, Buy Now / Add to Cart CTAs, and a desktop scroll-spy
 *          outline synced to product page section headings via IntersectionObserver.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating license tier labels/descriptions or sticky rail scroll height
 * - Changing scroll-spy IntersectionObserver thresholds, rootMargin, or static navItems
 *
 * DO NOT MODIFY HERE FOR:
 * - Outer sticky top offset (`lg:sticky lg:top-20`) — see ProductDetailClient.tsx / BundleDetailClient.tsx
 * - Section anchor DOM elements (`id="summary-30s"`, etc.) — see ProductDetailClient.tsx & HowToSetupGuide.tsx
 * - Express checkout dialog — see QuickBuyModal.tsx
 * ============================================================================
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck, ShoppingBag } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { cn } from "@/lib/cn";
import type { LicenseTier, ProductPricing, ProductSection } from "@/types/store";

interface StickyPurchaseRailProps {
  title: string;
  pricing: ProductPricing;
  isFree?: boolean;
  selectedTier: LicenseTier;
  onSelectTier: (tier: LicenseTier) => void;
  onBuyNow: () => void;
  onAddToCart: () => void;
  outlineSections?: ProductSection[];
  showEditorialLinks?: boolean;
}

// [CONFIG]: License tier options & descriptions shown in the sticky purchase card
const TIER_OPTIONS: {
  id: LicenseTier;
  label: string;
  hint: string;
}[] = [
  { id: "personal", label: "Personal", hint: "Individual & portfolio use" },
  {
    id: "commercial",
    label: "Commercial",
    hint: "Monetized channels & client work",
  },
];

export function StickyPurchaseRail({
  pricing,
  isFree,
  selectedTier,
  onSelectTier,
  onBuyNow,
  onAddToCart,
  outlineSections = [],
  showEditorialLinks = true,
}: StickyPurchaseRailProps) {
  const { formatProductPrice } = useCurrency();

  // [CONFIG]: Scroll-spy outline section IDs & labels (must match DOM section IDs on the page)
  const navItems = useMemo(() => {
    if (!showEditorialLinks) return [];
    const base = [
      { id: "summary-30s", label: "30 Second Summary" },
      { id: "whats-inside", label: "What's Inside & File Tree" },
      { id: "why-it-matters", label: "Why Creators Use This" },
      { id: "how-to-setup", label: "How to Setup & Use" },
      ...outlineSections.map((sec) => ({
        id: sec.id,
        label: sec.title,
        stepNumber: sec.stepNumber,
      })),
      { id: "reviews-section", label: "Buyer Reviews" },
    ];
    return base;
  }, [outlineSections, showEditorialLinks]);

  const [activeId, setActiveId] = useState<string>("summary-30s");

  useEffect(() => {
    if (navItems.length === 0) return;

    const elements = navItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    // [CONFIG]: Scroll-spy IntersectionObserver rootMargin & threshold tuning
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -55% 0px", threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [navItems]);

  return (
    // [CONFIG]: Sticky rail max-height & internal vertical scroll cap on desktop (lg:max-h-[calc(100vh-6rem)])
    <aside className="space-y-6 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto no-scrollbar">
      {/* Purchase Card */}
      <div className="editorial-card rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-serif text-4xl sm:text-[42px] font-semibold leading-none text-text-primary">
            {formatProductPrice(pricing, selectedTier)}
          </p>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-surface-elevated px-2.5 py-1 text-[10px] font-mono text-[var(--accent-verified)]">
            <ShieldCheck className="h-3 w-3" />
            Verified
          </span>
        </div>

        {!isFree && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-text-secondary">
              Select License Tier
            </p>
            <div className="space-y-2">
              {TIER_OPTIONS.map((tier) => {
                const active = selectedTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onSelectTier(tier.id)}
                    className={cn(
                      "apple-press flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left cursor-pointer",
                      active
                        ? "border-text-primary bg-surface-elevated shadow-sm"
                        : "border-[var(--border-subtle)] bg-transparent hover:border-[var(--border-hover)]"
                    )}
                  >
                    <div>
                      <p className="text-xs font-semibold text-text-primary">
                        {tier.label}
                      </p>
                      <p className="text-[11px] text-text-muted">{tier.hint}</p>
                    </div>
                    <span className="font-mono text-sm font-bold text-accent-warm">
                      {formatProductPrice(pricing, tier.id)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onBuyNow}
            className="apple-press flex w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 py-3 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 shadow-lg cursor-pointer"
          >
            <span>
              {isFree ? "Unlock Free in Library" : "Buy Now — Instant Zip"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {!isFree && (
            <button
              type="button"
              onClick={onAddToCart}
              className="apple-press flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-surface-elevated px-5 py-2.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)] cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Add to Cart</span>
            </button>
          )}
        </div>

        <ul className="space-y-1.5 border-t border-[var(--border-subtle)] pt-4 text-[11px] text-text-muted">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-verified)]" />
            <span>Private encrypted archive download</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-verified)]" />
            <span>Unique license key saved to your Library</span>
          </li>
        </ul>
      </div>

      {/* Right-Hand Scroll-Spy Outline */}
      {navItems.length > 0 && (
        <nav aria-label="Page outline" className="hidden lg:block px-2 space-y-2.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
            Asset Breakdown
          </p>
          <ul className="space-y-1.5 text-xs border-l border-[var(--border-subtle)] pl-3">
            {navItems.map((item) => {
              const isActive = activeId === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={cn(
                      "flex items-center gap-2 py-0.5 transition-colors",
                      isActive
                        ? "font-medium text-text-primary"
                        : "text-text-muted hover:text-text-secondary"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full shrink-0 transition-colors",
                        isActive ? "bg-accent-warm" : "bg-transparent"
                      )}
                    />
                    {"stepNumber" in item && item.stepNumber && (
                      <span className="font-mono text-[10px] text-text-muted">
                        {item.stepNumber}
                      </span>
                    )}
                    <span className="truncate">{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </aside>
  );
}
