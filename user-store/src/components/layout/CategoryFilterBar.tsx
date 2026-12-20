/**
 * ============================================================================
 * FILE: src/components/layout/CategoryFilterBar.tsx
 * PURPOSE: Horizontal scrollable pill navigation bar for filtering catalog
 *          assets by category, bestsellers, bundles, or freebies.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, renaming, or reordering category filter pills
 * - Changing pill active/inactive styling or horizontal scroll behavior
 *
 * DO NOT MODIFY HERE FOR:
 * - Desktop top-navbar category links (see src/components/layout/StoreNavbar.tsx)
 * - CatalogFilter union types (see src/types/store.ts)
 * - Category filtering logic (see src/lib/searchFilter.ts)
 * ============================================================================
 */

"use client";

import { cn } from "@/lib/cn";
import type { CatalogFilter } from "@/types/store";

export interface FilterPillOption {
  id: CatalogFilter;
  label: string;
}

// [CONFIG]: Category filter pill order and display labels for the horizontal filter bar.
export const CATALOG_FILTER_OPTIONS: FilterPillOption[] = [
  { id: "all", label: "ALL" },
  { id: "bundles", label: "BUNDLES" },
  { id: "digital-avatars", label: "AVATARS" },
  { id: "graphics-kits", label: "GRAPHICS" },
  { id: "ui-templates", label: "UI KITS" },
  { id: "ai-systems", label: "AI & PROMPTS" },
  { id: "bestsellers", label: "BESTSELLERS" },
  { id: "freebies", label: "FREEBIES" },
];

interface CategoryFilterBarProps {
  activeFilter: CatalogFilter;
  onSelectFilter: (filter: CatalogFilter) => void;
}

export function CategoryFilterBar({
  activeFilter,
  onSelectFilter,
}: CategoryFilterBarProps) {
  return (
    <nav
      aria-label="Product categories"
      className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-3.5 sm:pt-4 pb-1"
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar snap-x snap-mandatory">
        {CATALOG_FILTER_OPTIONS.map((option) => {
          const isActive = activeFilter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelectFilter(option.id)}
              className={cn(
                "apple-press snap-start shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-medium tracking-wider cursor-pointer border",
                isActive
                  ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)] border-transparent shadow-sm"
                  : "bg-surface/40 text-text-muted border-[var(--border-subtle)] hover:border-[var(--border-hover)] hover:text-text-primary hover:bg-surface/80"
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
