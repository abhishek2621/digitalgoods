/**
 * ============================================================================
 * FILE: src/components/product-detail/HowToSetupGuide.tsx
 * PURPOSE: Renders the integrated editorial blog narrative ("Why It Matters"),
 *          ideal use-case pills, numbered step-by-step setup walkthrough,
 *          and mid-article conversion CTA callout on product detail pages.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating the editorial guide section layout, step card UI, or Pro Tip styling
 * - Changing section anchor IDs ("why-it-matters", "how-to-setup") or mid-article CTA copy
 *
 * DO NOT MODIFY HERE FOR:
 * - Expandable module checklists below the setup guide — see ProductAccordion.tsx
 * - Right-hand scroll-spy links targeting these section IDs — see StickyPurchaseRail.tsx
 * - Checkout or free-unlock execution logic — see ProductDetailClient.tsx
 * ============================================================================
 */
"use client";

import {
  ArrowRight,
  BookOpen,
  Lightbulb,
  ShieldCheck,
  ShoppingBag,
  Terminal,
} from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import type { LicenseTier, ProductEditorialGuide, ProductPricing } from "@/types/store";

interface HowToSetupGuideProps {
  guide?: Partial<ProductEditorialGuide> | null;
  pricing: ProductPricing;
  isFree?: boolean;
  selectedTier: LicenseTier;
  onBuyNow: () => void;
  onAddToCart: () => void;
}

export function HowToSetupGuide({
  guide,
  pricing,
  isFree,
  selectedTier,
  onBuyNow,
  onAddToCart,
}: HowToSetupGuideProps) {
  const { formatProductPrice } = useCurrency();

  const readTimeLabel =
    guide?.readTimeLabel?.trim() || "3 min read · Setup Guide";
  const whyItMattersHeading =
    guide?.whyItMattersHeading?.trim() || "Why Creators Use This Pack";
  const whyItMattersBody = Array.isArray(guide?.whyItMattersBody)
    ? guide.whyItMattersBody.filter(
        (paragraph): paragraph is string =>
          typeof paragraph === "string" && paragraph.trim().length > 0
      )
    : [];
  const useCases = Array.isArray(guide?.useCases)
    ? guide.useCases.filter(
        (useCase): useCase is string =>
          typeof useCase === "string" && useCase.trim().length > 0
      )
    : [];
  const setupHeading =
    guide?.setupHeading?.trim() || "How to Setup & Use This Pack";
  const setupIntro =
    guide?.setupIntro?.trim() ||
    "Follow these quick steps after downloading the encrypted archive from your Library:";
  const setupSteps = Array.isArray(guide?.setupSteps)
    ? guide.setupSteps.filter(
        (step): step is NonNullable<ProductEditorialGuide["setupSteps"]>[number] =>
          Boolean(step && typeof step === "object")
      )
    : [];

  return (
    <div className="space-y-10 pt-2">
      {/* Editorial Blog Section: Why It Matters */}
      {/* [CONFIG]: Built-in editorial blog section ID ("why-it-matters") & anchor scroll offset (scroll-mt-24) */}
      {(whyItMattersBody.length > 0 || useCases.length > 0) && (
        <section id="why-it-matters" className="scroll-mt-24 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-(--border-subtle) bg-surface px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-text-muted">
            <BookOpen className="h-3 w-3 text-accent-warm" />
            <span>{readTimeLabel}</span>
          </div>

          <h2 className="font-serif text-3xl text-text-primary leading-tight">
            {whyItMattersHeading}
          </h2>

          {whyItMattersBody.length > 0 && (
            <div className="space-y-3 text-sm sm:text-base leading-relaxed text-text-secondary">
              {whyItMattersBody.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          )}

          {useCases.length > 0 && (
            <div className="pt-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted mb-2.5">
                IDEAL USE CASES
              </p>
              <div className="flex flex-wrap gap-2">
                {useCases.map((useCase) => (
                  <span
                    key={useCase}
                    className="rounded-full border border-(--border-subtle) bg-surface px-3.5 py-1 text-xs text-text-secondary"
                  >
                    {useCase}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Step-by-Step How to Setup & Use Walkthrough */}
      {/* [CONFIG]: Built-in setup guide section ID ("how-to-setup") targeted by hero badge, dock, and scroll-spy */}
      {setupSteps.length > 0 && (
        <section id="how-to-setup" className="scroll-mt-24 space-y-5">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl text-text-primary">
              {setupHeading}
            </h2>
            <p className="text-sm sm:text-base text-text-secondary">
              {setupIntro}
            </p>
          </div>

          <div className="space-y-4">
            {setupSteps.map((step, idx) => (
              <article
                key={`${step.stepNumber ?? idx}-${step.title ?? idx}`}
                className="editorial-card rounded-2xl p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-(--bg-pill) border border-(--border-subtle) font-mono text-xs font-semibold text-accent-warm">
                    {step.stepNumber || String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-base font-semibold text-text-primary">
                    {step.title || `Step ${idx + 1}`}
                  </h3>
                </div>

                {step.description && (
                  <p className="text-sm leading-relaxed text-text-secondary sm:pl-10">
                    {step.description}
                  </p>
                )}

                {step.snippetOrFile && (
                  <div className="sm:pl-10">
                    <div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-(--border-subtle) bg-surface-elevated px-3 py-1.5 font-mono text-xs text-text-primary overflow-x-auto no-scrollbar">
                      <Terminal className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      <span className="truncate">{step.snippetOrFile}</span>
                    </div>
                  </div>
                )}

                {step.proTip && (
                  <div className="sm:pl-10">
                    <p className="flex items-start gap-2 rounded-xl border border-(--border-subtle) bg-surface-elevated/60 px-3.5 py-2.5 text-xs text-text-secondary">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-warm" />
                      <span>
                        <strong className="font-medium text-text-primary">
                          Pro Tip:
                        </strong>{" "}
                        {step.proTip}
                      </span>
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Purposeful Mid-Article Conversion Callout (right after reader sees the setup flow) */}
      {/* [CONFIG]: Built-in mid-article conversion banner copy & action triggers */}
      <div className="editorial-card rounded-2xl p-6 sm:p-7 bg-linear-to-br from-surface to-surface-elevated border-(--border-hover) flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-(--accent-verified)">
            <ShieldCheck className="h-3.5 w-3.5" />
            READY TO SHIP THIS WORKFLOW
          </p>
          <h3 className="font-serif text-2xl text-text-primary">
            Get instant access &amp; start in 5 minutes
          </h3>
          <p className="text-xs text-text-secondary">
            Includes clean source files, lifetime updates, and{" "}
            <span className="font-medium text-text-primary capitalize">
              {selectedTier}
            </span>{" "}
            license key.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isFree && (
            <button
              type="button"
              onClick={onAddToCart}
              className="apple-press inline-flex items-center gap-1.5 rounded-full border border-(--border-subtle) bg-surface px-4 py-2.5 text-xs font-medium text-text-primary hover:border-(--border-hover) cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Add to Cart</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBuyNow}
            className="apple-press inline-flex items-center gap-2 rounded-full bg-(--bg-pill-active) px-5 py-2.5 text-xs font-semibold text-(--text-inverse) hover:opacity-90 shadow-lg cursor-pointer"
          >
            <span>
              {isFree
                ? "Unlock Free Now"
                : `Buy Now — ${formatProductPrice(pricing, selectedTier)}`}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
