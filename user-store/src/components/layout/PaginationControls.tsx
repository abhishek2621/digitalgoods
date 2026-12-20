/**
 * ============================================================================
 * FILE: src/components/layout/PaginationControls.tsx
 * PURPOSE: Accessible prev/next and numbered page navigation bar for paginated
 *          catalog views, displaying the current item range summary.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing pagination button styling, summary copy, or page-number windowing
 * - Adjusting single-page hide behavior (`totalPages <= 1`)
 *
 * DO NOT MODIFY HERE FOR:
 * - Items-per-page count (see src/components/storefront/ExploreCatalogClient.tsx)
 * - Catalog filtering or page reset logic (see src/components/storefront/ExploreCatalogClient.tsx)
 * ============================================================================
 */

"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <nav
      aria-label="Catalog pagination"
      className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6"
    >
      <p className="font-mono text-xs text-text-muted">
        Showing{" "}
        <span className="text-text-primary font-medium">
          {startItem}–{endItem}
        </span>{" "}
        of <span className="text-text-primary font-medium">{totalItems}</span>
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
          className="apple-press inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-surface px-3.5 text-xs font-medium text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Prev</span>
        </button>

        {pages.map((pageNum) => {
          const isActive = pageNum === currentPage;
          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              aria-label={`Page ${pageNum}`}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "apple-press inline-flex h-9 w-9 items-center justify-center rounded-full border font-mono text-xs cursor-pointer",
                isActive
                  ? "border-transparent bg-[var(--bg-pill-active)] font-semibold text-[var(--text-inverse)] shadow-sm"
                  : "border-[var(--border-subtle)] bg-surface text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary"
              )}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
          className="apple-press inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-surface px-3.5 text-xs font-medium text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}
