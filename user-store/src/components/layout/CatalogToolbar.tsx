/**
 * ============================================================================
 * FILE: src/components/layout/CatalogToolbar.tsx
 * PURPOSE: Renders the catalog header row (mobile category strip, page title,
 *          subtitle) alongside interactive Filter (format/tool + price tier)
 *          and Sort dropdown controls.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, renaming, or reordering Sort or Tool/Format filter options
 * - Adjusting the Filter/Sort dropdown UI, icons, or clear-selection behavior
 *
 * DO NOT MODIFY HERE FOR:
 * - Underlying filtering or sorting logic (see src/lib/searchFilter.ts)
 * - Budget price thresholds per currency (see src/lib/formatPrice.ts)
 * - Category pill definitions (see src/components/layout/CategoryFilterBar.tsx)
 * ============================================================================
 */

"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { cn } from "@/lib/cn";
import { formatPrice, getBudgetThreshold } from "@/lib/formatPrice";
import { useEscapeKey } from "@/lib/useEscapeKey";

export type SortOption = "featured" | "bestselling" | "price-asc" | "price-desc";
export type ToolFilter = "all" | "3d" | "figma" | "nextjs" | "canva" | "ai";
export type PriceFilter = "all" | "free" | "budget" | "premium";

// [CONFIG]: Sort dropdown options shown in the CatalogToolbar Sort menu.
const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "bestselling", label: "Most Popular" },
  { id: "price-asc", label: "Price: Low → High" },
  { id: "price-desc", label: "Price: High → Low" },
];

// [CONFIG]: File format & tool filter options shown in the CatalogToolbar Filter menu.
const TOOL_OPTIONS: { id: ToolFilter; label: string }[] = [
  { id: "all", label: "All Formats" },
  { id: "3d", label: "3D / VRM / Blender" },
  { id: "figma", label: "Figma" },
  { id: "nextjs", label: "Next.js / TSX" },
  { id: "canva", label: "Canva" },
  { id: "ai", label: "AI / Notion" },
];

interface CatalogToolbarProps {
  title: string;
  subtitle: string;
  toolFilter: ToolFilter;
  onSelectTool: (tool: ToolFilter) => void;
  priceFilter: PriceFilter;
  onSelectPrice: (price: PriceFilter) => void;
  sortBy: SortOption;
  onSelectSort: (sort: SortOption) => void;
  showFilterAndSort?: boolean;
}

export function CatalogToolbar({
  title,
  subtitle,
  toolFilter,
  onSelectTool,
  priceFilter,
  onSelectPrice,
  sortBy,
  onSelectSort,
  showFilterAndSort = true,
}: CatalogToolbarProps) {
  const { currency } = useCurrency();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  useEscapeKey(isFilterOpen || isSortOpen, () => {
    setIsFilterOpen(false);
    setIsSortOpen(false);
  });

  useEffect(() => {
    if (!isFilterOpen && !isSortOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        isFilterOpen &&
        filterMenuRef.current &&
        !filterMenuRef.current.contains(target)
      ) {
        setIsFilterOpen(false);
      }
      if (
        isSortOpen &&
        sortMenuRef.current &&
        !sortMenuRef.current.contains(target)
      ) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isFilterOpen, isSortOpen]);

  const activeFilterCount =
    (toolFilter !== "all" ? 1 : 0) + (priceFilter !== "all" ? 1 : 0);

  const activeSortLabel =
    SORT_OPTIONS.find((o) => o.id === sortBy)?.label ?? "Featured";

  const thresholdFormatted = formatPrice(
    getBudgetThreshold(currency),
    currency
  );

  // [CONFIG]: Price tier filter options; budget threshold is derived from CurrencyContext via getBudgetThreshold().
  const priceOptions: { id: PriceFilter; label: string }[] = [
    { id: "all", label: "All Prices" },
    { id: "free", label: "Free Only" },
    {
      id: "budget",
      label: `Under ${thresholdFormatted}`,
    },
    {
      id: "premium",
      label: `${thresholdFormatted} & Above`,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Page Title Row with Filter & Sort Dropdowns at the Right End */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-text-primary">
            {title}
          </h1>
          <p className="mt-1 text-xs text-text-muted">{subtitle}</p>
        </div>

        {showFilterAndSort && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Filter Dropdown */}
            <div ref={filterMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsFilterOpen((prev) => !prev);
                  setIsSortOpen(false);
                }}
                aria-expanded={isFilterOpen}
                className={cn(
                  "apple-press inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium cursor-pointer",
                  isFilterOpen || activeFilterCount > 0
                    ? "border-text-primary bg-surface-elevated text-text-primary"
                    : "border-[var(--border-subtle)] bg-surface text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary"
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--bg-pill-active)] px-1 font-mono text-[10px] font-semibold text-[var(--text-inverse)]">
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    isFilterOpen && "rotate-180"
                  )}
                />
              </button>

              {isFilterOpen && (
                <div className="animate-fade-up glass-panel absolute left-0 sm:left-auto sm:right-0 mt-2 w-[min(90vw,320px)] rounded-2xl bg-[var(--bg-glass-strong)] p-4 z-30 shadow-2xl space-y-4">
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                      FILE FORMAT &amp; TOOL
                    </p>
                    <div className="space-y-1">
                      {TOOL_OPTIONS.map((opt) => {
                        const selected = toolFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onSelectTool(opt.id)}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs cursor-pointer transition-colors",
                              selected
                                ? "bg-surface-elevated font-medium text-text-primary"
                                : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
                            )}
                          >
                            <span>{opt.label}</span>
                            {selected && (
                              <Check className="h-3.5 w-3.5 text-accent-warm" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                      PRICE RANGE ({currency})
                    </p>
                    <div className="space-y-1">
                      {priceOptions.map((opt) => {
                        const selected = priceFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onSelectPrice(opt.id)}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs cursor-pointer transition-colors",
                              selected
                                ? "bg-surface-elevated font-medium text-text-primary"
                                : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
                            )}
                          >
                            <span>{opt.label}</span>
                            {selected && (
                              <Check className="h-3.5 w-3.5 text-accent-warm" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeFilterCount > 0 && (
                    <div className="border-t border-[var(--border-subtle)] pt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTool("all");
                          onSelectPrice("all");
                        }}
                        className="text-[11px] font-medium text-text-muted hover:text-text-primary cursor-pointer"
                      >
                        Clear selections
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sort Dropdown */}
            <div ref={sortMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsSortOpen((prev) => !prev);
                  setIsFilterOpen(false);
                }}
                aria-expanded={isSortOpen}
                className={cn(
                  "apple-press inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium cursor-pointer",
                  sortBy !== "featured"
                    ? "border-text-primary bg-surface-elevated text-text-primary"
                    : "border-[var(--border-subtle)] bg-surface text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary"
                )}
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>Sort: {activeSortLabel}</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    isSortOpen && "rotate-180"
                  )}
                />
              </button>

              {isSortOpen && (
                <div className="animate-fade-up glass-panel absolute right-0 mt-2 w-52 rounded-2xl bg-[var(--bg-glass-strong)] p-1.5 z-30 shadow-2xl">
                  {SORT_OPTIONS.map((opt) => {
                    const selected = sortBy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onSelectSort(opt.id);
                          setIsSortOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs cursor-pointer transition-colors",
                          selected
                            ? "bg-surface-elevated font-medium text-text-primary"
                            : "text-text-secondary hover:bg-surface-hover/60 hover:text-text-primary"
                        )}
                      >
                        <span>{opt.label}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-accent-warm" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
