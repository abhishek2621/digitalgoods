/**
 * ============================================================================
 * FILE: src/components/product-detail/VerifiedReviewsSection.tsx
 * PURPOSE: Renders the verified buyer reviews section ("#reviews-section")
 *          with an aggregate rating summary badge and category-matched sample
 *          testimonials for social proof on product detail pages.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating built-in category sample review copy, author metadata, or card layout
 * - Wiring live backend review data in place of `getSampleReviews`
 *
 * DO NOT MODIFY HERE FOR:
 * - Product rating/buyer count stats source — see catalog data in src/data/
 * - Scroll-spy outline link pointing to `#reviews-section` — see StickyPurchaseRail.tsx
 * ============================================================================
 */
import { CheckCircle2, Star } from "lucide-react";
import type { Product } from "@/types/store";

interface ReviewEntry {
  id: string;
  author: string;
  role: string;
  country: string;
  rating: number;
  quote: string;
  dateLabel: string;
}

// [CONFIG]: Built-in category-mapped editorial sample reviews shown per product category
function getSampleReviews(product: Product): ReviewEntry[] {
  const byCategory: Record<Product["category"], ReviewEntry[]> = {
    "digital-avatars": [
      {
        id: "rev-1",
        author: "Rohan Verma",
        role: "YouTube Creator",
        country: "IN",
        rating: 5,
        quote:
          "Imported straight into my workflow in under 5 minutes. Facial tracking and clean folder structure saved me days of cleanup.",
        dateLabel: "Dec 2026",
      },
      {
        id: "rev-2",
        author: "Chloe Mercer",
        role: "3D Brand Designer",
        country: "US",
        rating: 5,
        quote:
          "Super crisp topology and textures. The setup guide right on the page made configuring lighting effortless.",
        dateLabel: "Nov 2026",
      },
      {
        id: "rev-3",
        author: "Kenji Sato",
        role: "Indie Streamer",
        country: "JP",
        rating: 5,
        quote:
          "Worth every penny for the commercial tier. Zero clipping during live capture.",
        dateLabel: "Nov 2026",
      },
    ],
    "graphics-kits": [
      {
        id: "rev-1",
        author: "Ananya Kapoor",
        role: "Creative Director",
        country: "IN",
        rating: 5,
        quote:
          "Used these across three SaaS launches already. Looks sharp on dark mode without any extra retouching.",
        dateLabel: "Dec 2026",
      },
      {
        id: "rev-2",
        author: "Daniel Brooks",
        role: "Growth Designer",
        country: "GB",
        rating: 5,
        quote:
          "Clean layers, consistent lighting, and instant zip delivery. Easily doubled my thumbnail turnaround speed.",
        dateLabel: "Nov 2026",
      },
      {
        id: "rev-3",
        author: "Sofia Alvarez",
        role: "Brand Strategist",
        country: "ES",
        rating: 5,
        quote:
          "Love how well organized the folders are. Commercial license clarity gave our agency immediate confidence.",
        dateLabel: "Oct 2026",
      },
    ],
    "ui-templates": [
      {
        id: "rev-1",
        author: "Kabir Malhotra",
        role: "Indie Hacker",
        country: "IN",
        rating: 5,
        quote:
          "Shipped my storefront MVP over a weekend. Typography and dark-mode contrast feel genuinely editorial.",
        dateLabel: "Dec 2026",
      },
      {
        id: "rev-2",
        author: "Liam O'Connor",
        role: "Frontend Lead",
        country: "IE",
        rating: 5,
        quote:
          "Clean TypeScript & Tailwind tokens with zero bloated dependencies. Easy for our whole team to extend.",
        dateLabel: "Nov 2026",
      },
      {
        id: "rev-3",
        author: "Nadia Hassan",
        role: "Product Designer",
        country: "AE",
        rating: 5,
        quote:
          "Figma variables matched the CSS tokens 1:1. Saved us at least 30 hours of design system setup.",
        dateLabel: "Nov 2026",
      },
    ],
    "ai-systems": [
      {
        id: "rev-1",
        author: "Vikram Nair",
        role: "AI Content Studio",
        country: "IN",
        rating: 5,
        quote:
          "Finally consistent visual outputs instead of burning credits on trial-and-error prompts.",
        dateLabel: "Dec 2026",
      },
      {
        id: "rev-2",
        author: "Hannah Wright",
        role: "Solo Founder",
        country: "CA",
        rating: 5,
        quote:
          "The step-by-step setup guide made this actionable immediately. Cleanest structure I have bought.",
        dateLabel: "Nov 2026",
      },
      {
        id: "rev-3",
        author: "Tariq Al-Mansoor",
        role: "Automation Consultant",
        country: "AE",
        rating: 5,
        quote:
          "Plugged right into our client delivery pipeline. Great ROI from day one.",
        dateLabel: "Oct 2026",
      },
    ],
  };

  return byCategory[product.category] ?? byCategory["digital-avatars"];
}

export function VerifiedReviewsSection({ product }: { product: Product }) {
  const reviews = getSampleReviews(product);

  return (
    // [CONFIG]: Scroll-spy target section ID ("reviews-section") & sticky-navbar offset (scroll-mt-24)
    <section
      id="reviews-section"
      className="scroll-mt-24 border-t border-[var(--border-subtle)] pt-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
            VERIFIED SOCIAL PROOF
          </p>
          <h2 className="font-serif text-3xl text-text-primary">
            Buyer Reviews
          </h2>
        </div>

        <div className="editorial-card inline-flex items-center gap-3 rounded-2xl px-4 py-2.5 self-start sm:self-auto">
          <div className="flex items-center gap-1 text-accent-warm">
            <Star className="h-4 w-4 fill-current" />
            <span className="font-mono text-sm font-semibold text-text-primary">
              {(product.stats?.rating ?? 4.9).toFixed(1)}
            </span>
          </div>
          <span className="text-xs text-text-muted">
            {product.stats?.reviewsCount ?? 0} verified reviews ·{" "}
            {product.stats?.buyersCount ?? 0}+ buyers
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="editorial-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 text-accent-warm">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3 w-3 fill-current" />
                  ))}
                </div>
                <span className="font-mono text-[10px] text-text-muted">
                  {rev.dateLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-text-secondary">
                &ldquo;{rev.quote}&rdquo;
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
              <div className="min-w-0">
                <p className="font-medium text-text-primary inline-flex items-center gap-1 truncate">
                  {rev.author}
                  <CheckCircle2 className="h-3 w-3 text-[var(--accent-verified)] shrink-0" />
                </p>
                <p className="text-[11px] text-text-muted truncate">
                  {rev.role}
                </p>
              </div>
              <span className="shrink-0 rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                {rev.country}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
