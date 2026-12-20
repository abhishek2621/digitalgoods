/**
 * ============================================================================
 * FILE: src/components/product-detail/ProductAccordion.tsx
 * PURPOSE: Renders expandable numbered product breakdown sections containing
 *          summaries, highlighted file chips, and implementation checklists.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing accordion expand/collapse behavior (e.g., single-open vs multi-open)
 * - Updating section pill formatting, file chip styling, or checklist layout
 *
 * DO NOT MODIFY HERE FOR:
 * - Syncing section links in the right-hand table of contents — see StickyPurchaseRail.tsx
 * - The numbered setup walkthrough cards above the accordion — see HowToSetupGuide.tsx
 * ============================================================================
 */
"use client";

import { useState } from "react";
import { CheckSquare, ChevronDown, ChevronUp } from "lucide-react";
import type { ProductSection } from "@/types/store";

interface ProductAccordionProps {
  sections: ProductSection[];
}

export function ProductAccordion({ sections }: ProductAccordionProps) {
  const safeSections = Array.isArray(sections) ? sections : [];
  // [CONFIG]: Default expanded accordion state — opens the first section by default
  const [openIds, setOpenIds] = useState<string[]>(() =>
    safeSections.length > 0 ? [safeSections[0].id] : []
  );

  const toggleSection = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6 pt-4">
      {safeSections.map((section) => {
        const isOpen = openIds.includes(section.id);
        return (
          // [CONFIG]: Section anchor ID & sticky-navbar scroll offset (scroll-mt-24) for scroll-spy links
          <section
            key={section.id}
            id={section.id}
            className="scroll-mt-24 border-t border-[var(--border-subtle)] pt-6"
          >
            <div className="flex items-center justify-center mb-4">
              <span className="rounded-full border border-[var(--border-subtle)] bg-surface px-3 py-0.5 font-mono text-[10px] uppercase tracking-widest text-text-muted">
                SECTION #{section.stepNumber}
              </span>
            </div>

            <button
              type="button"
              onClick={() => toggleSection(section.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 text-left cursor-pointer group"
            >
              <h3 className="font-serif text-2xl sm:text-3xl text-text-primary group-hover:opacity-85 transition-opacity">
                {section.title}
              </h3>
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-text-secondary">
                {isOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </button>

            {isOpen && (
              <div className="animate-fade-up mt-4 space-y-4">
                <p className="text-sm leading-relaxed text-text-secondary">
                  {section.summary}
                </p>

                {section.highlightedFiles &&
                  section.highlightedFiles.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {section.highlightedFiles.map((file) => (
                        <code
                          key={file}
                          className="rounded-md border border-[var(--border-subtle)] bg-surface-elevated px-2.5 py-1 font-mono text-xs text-text-primary"
                        >
                          {file}
                        </code>
                      ))}
                    </div>
                  )}

                <ul className="space-y-2.5 pt-1">
                  {(section.checklist ?? []).map((line) => (
                    <li
                      key={line}
                      className="flex items-start gap-2.5 text-sm text-text-secondary"
                    >
                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
