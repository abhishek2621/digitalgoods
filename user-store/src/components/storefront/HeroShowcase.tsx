/**
 * ============================================================================
 * FILE: src/components/storefront/HeroShowcase.tsx
 * PURPOSE: Editorial homepage hero section featuring the marketplace value
 *          proposition, primary CTAs, and the 4-category glassmorphic
 *          discovery grid.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating the 4-category discovery grid tiles, pack counts, or accent colors
 * - Changing hero headline/subcopy or primary CTA buttons
 *
 * DO NOT MODIFY HERE FOR:
 * - Brand name or tagline constants (see src/config/brand.ts)
 * - Category filtering on `/explore` (see src/components/storefront/ExploreCatalogClient.tsx)
 * ============================================================================
 */

"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Layers,
  LayoutTemplate,
  Palette,
  ShieldCheck,
  User,
} from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import type { CatalogFilter } from "@/types/store";

interface CategoryTile {
  filter: CatalogFilter;
  title: string;
  description: string;
  formats: string;
  countLabel: string;
  accentClass: string;
  icon: typeof User;
}

// [CONFIG]: Hero 4-category discovery grid tiles (category route, copy, formats, count label, and icon accent).
const MARKETPLACE_CATEGORIES: CategoryTile[] = [
  {
    filter: "digital-avatars",
    title: "Digital Avatars",
    description: "3D VRM rigs, VTuber models & consistent AI persona kits.",
    formats: ".VRM · .BLEND · .PNG",
    countLabel: "5 Packs",
    accentClass: "text-[#F2A7C3]",
    icon: User,
  },
  {
    filter: "graphics-kits",
    title: "Graphics & Brand Kits",
    description: "3D glass icons, thumbnail layouts & 4K editorial textures.",
    formats: ".FIG · .PNG · .CUBE",
    countLabel: "5 Packs",
    accentClass: "text-[#F6D592]",
    icon: Palette,
  },
  {
    filter: "ui-templates",
    title: "UI Kits & Templates",
    description: "Next.js dashboards, storefront kits & Framer systems.",
    formats: ".FIG · .TSX · .CSS",
    countLabel: "4 Packs",
    accentClass: "text-[#9BD4C2]",
    icon: LayoutTemplate,
  },
  {
    filter: "ai-systems",
    title: "AI & Prompt Systems",
    description: "Structured prompt engines, workflows & Notion OS hubs.",
    formats: ".JSON · .MD · Notion",
    countLabel: "3 Packs",
    accentClass: "text-[#C9A8F5]",
    icon: Bot,
  },
];

export function HeroShowcase() {
  return (
    <section
      aria-label="Marketplace overview"
      className="relative w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[#161615]"
    >
      {/* Subtle Ambient Radial Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-accent-warm/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-1/6 h-96 w-96 rounded-full bg-[#F2A7C3]/[0.05] blur-3xl"
      />

      {/* Main Marketplace Hero Body */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Marketplace Pitch & Action Triggers */}
          <div className="lg:col-span-6 min-w-0 flex flex-col items-center text-center lg:items-start lg:text-left space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-surface px-3.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-text-secondary">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-verified)]" />
              <span>Safe &amp; Verified Digital Marketplace</span>
            </div>

            <div className="space-y-3.5">
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] leading-[1.05] tracking-tight text-text-primary">
                Digital assets built for modern creators &amp; studios.
              </h1>
              <p className="mx-auto lg:mx-0 text-sm sm:text-base leading-relaxed text-text-secondary max-w-xl">
                One secure storefront to buy ready-to-use digital avatars,
                brand graphics, UI kits, and AI prompt systems — with instant
                downloads and transparent commercial licensing.
              </p>
            </div>

            <div className="flex w-full sm:w-auto flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-2.5 sm:gap-3 pt-1">
              <Link
                href="/explore"
                className="apple-press inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-6 py-3 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 shadow-lg"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <Link
                href="/explore?category=bundles"
                className="apple-press inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-surface px-5 py-3 text-xs font-medium text-text-primary hover:border-[var(--border-hover)]"
              >
                <Layers className="h-3.5 w-3.5 text-accent-warm" />
                <span>Browse Bundles (Save up to 42%)</span>
              </Link>
            </div>
          </div>

          {/* Right Marketplace Categories Discovery Grid (Pure Categories — Frosted Glassmorphism) */}
          <div className="lg:col-span-6 min-w-0 relative space-y-3">
            {/* Soft Ambient Orbs Behind Glass Cards */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 -left-6 h-52 w-52 rounded-full bg-[#F2A7C3]/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 right-0 h-56 w-56 rounded-full bg-[#9BD4C2]/14 blur-3xl"
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                WHAT YOU&apos;LL FIND ON {BRAND_CONFIG.name.toUpperCase()}
              </p>
              <Link
                href="/explore?category=freebies"
                className="text-[11px] font-mono text-accent-warm hover:underline"
              >
                Free Starter Packs →
              </Link>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {MARKETPLACE_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.filter}
                    href={`/explore?category=${cat.filter}`}
                    className="apple-press group rounded-2xl border border-white/[0.12] bg-white/[0.045] backdrop-blur-2xl backdrop-saturate-180 p-5 text-left flex flex-col justify-between gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_44px_-22px_rgba(0,0,0,0.85)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-white/[0.08] hover:border-white/25"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.14] bg-white/[0.06] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                        <Icon className={`h-5 w-5 ${cat.accentClass}`} />
                      </div>
                      <span className="rounded-full bg-white/[0.07] border border-white/[0.12] px-2.5 py-0.5 font-mono text-[10px] text-text-secondary">
                        {cat.countLabel}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="text-sm font-semibold text-text-primary flex items-center justify-between gap-2">
                        <span>{cat.title}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-text-primary" />
                      </h2>
                      <p className="text-xs leading-relaxed text-text-secondary">
                        {cat.description}
                      </p>
                    </div>

                    <p className="font-mono text-[10px] text-text-muted border-t border-white/[0.08] pt-2.5">
                      {cat.formats}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
