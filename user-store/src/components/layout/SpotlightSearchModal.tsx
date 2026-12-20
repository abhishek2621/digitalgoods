/**
 * ============================================================================
 * FILE: src/components/layout/SpotlightSearchModal.tsx
 * PURPOSE: Global Command-K (⌘K) Spotlight search modal with keyboard
 *          navigation (ArrowUp/Down/Enter/Escape) across all bundles and
 *          products.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing Spotlight result count caps, matching fields, or input placeholder
 * - Adjusting modal layout, keyboard shortcuts display, or result row styling
 *
 * DO NOT MODIFY HERE FOR:
 * - Global ⌘K listener or open/close context state (see src/context/SpotlightContext.tsx)
 * - Catalog data sources (see src/services/catalogService.ts)
 * ============================================================================
 */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Layers, Search, X } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { cn } from "@/lib/cn";
import { useEscapeKey } from "@/lib/useEscapeKey";
import { getAllBundles, getAllProducts } from "@/services/catalogService";

interface SpotlightSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchEntry {
  id: string;
  kind: "bundle" | "product";
  title: string;
  subtitle: string;
  badge: string;
  href: string;
  thumbnailUrl: string;
  priceFormatted: string;
}

function SpotlightBody({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { formatProductPrice } = useCurrency();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const allEntries = useMemo<SearchEntry[]>(() => {
    const bundleEntries: SearchEntry[] = getAllBundles().map((b) => ({
      id: b.id,
      kind: "bundle",
      title: b.title,
      subtitle: `${b.totalAssetsLabel} · ${b.savingsBadge}`,
      badge: "BUNDLE",
      href: `/bundles/${b.slug}`,
      thumbnailUrl: b.coverImageUrl,
      priceFormatted: formatProductPrice(b.pricing),
    }));

    const productEntries: SearchEntry[] = getAllProducts().map((p) => ({
      id: p.id,
      kind: "product",
      title: p.title,
      subtitle: `${p.creator.name} · ${p.specs.fileFormats.join(" ")}`,
      badge: p.badge,
      href: `/products/${p.slug}`,
      thumbnailUrl: p.previewMedia.thumbnailUrl,
      priceFormatted: formatProductPrice(p.pricing),
    }));

    return [...bundleEntries, ...productEntries];
  }, [formatProductPrice]);

  // [CONFIG]: Spotlight result caps — shows up to 7 default entries when query is empty, 8 matches when searching.
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 7);
    return allEntries
      .filter(
        (entry) =>
          entry.title.toLowerCase().includes(q) ||
          entry.subtitle.toLowerCase().includes(q) ||
          entry.badge.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [allEntries, query]);

  const clampedIndex = Math.min(selectedIndex, Math.max(0, results.length - 1));

  const navigateTo = (href: string) => {
    onClose();
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[clampedIndex];
      if (target) navigateTo(target.href);
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className="animate-modal-in glass-panel relative z-10 w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-[var(--bg-glass-strong)] overflow-hidden shadow-2xl"
    >
      <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

      {/* Search Input Row */}
      <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3.5">
        <Search className="h-4 w-4 shrink-0 text-text-muted" />
        {/* [CONFIG]: Spotlight search input placeholder text */}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedIndex(0);
          }}
          placeholder="Search avatars, UI kits, graphics, bundles..."
          className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
        />
        <kbd className="hidden sm:inline-flex rounded border border-[var(--border-subtle)] bg-surface px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
          ESC
        </kbd>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close spotlight search"
          className="apple-press rounded-full p-1 text-text-muted hover:text-text-primary sm:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Results List */}
      <div className="max-h-[60vh] overflow-y-auto p-2.5 space-y-1 no-scrollbar">
        {results.length === 0 ? (
          <div className="py-10 text-center text-xs text-text-muted">
            No matching digital assets found for &quot;{query}&quot;.
          </div>
        ) : (
          results.map((entry, idx) => {
            const isSelected = idx === clampedIndex;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => navigateTo(entry.href)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer",
                  isSelected
                    ? "bg-surface-elevated border border-[var(--border-hover)]"
                    : "border border-transparent hover:bg-surface-elevated/60"
                )}
              >
                <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
                  <Image
                    src={entry.thumbnailUrl}
                    alt={entry.title}
                    fill
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-medium text-text-primary truncate">
                      {entry.title}
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--bg-pill)] px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                      {entry.kind === "bundle" && (
                        <Layers className="h-2.5 w-2.5 text-accent-warm" />
                      )}
                      {entry.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-muted truncate mt-0.5">
                    {entry.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-bold text-accent-warm">
                    {entry.priceFormatted}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-text-muted" />
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer Hint */}
      <div className="hidden sm:flex items-center justify-between border-t border-[var(--border-subtle)] bg-surface/50 px-5 py-2.5 text-[11px] text-text-muted">
        <span>Use ↑ ↓ to navigate · Enter to open</span>
        <span className="font-mono">⌘K Spotlight</span>
      </div>
    </div>
  );
}

export function SpotlightSearchModal({
  isOpen,
  onClose,
}: SpotlightSearchModalProps) {
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-20 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight search"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
      />
      <SpotlightBody onClose={onClose} />
    </div>
  );
}
