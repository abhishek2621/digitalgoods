/**
 * ============================================================================
 * FILE: src/components/layout/EditorialFooter.tsx
 * PURPOSE: Global editorial footer displaying brand summary, social links,
 *          four navigation link columns, oversized KromaVault watermark
 *          wordmark, and copyright/support metadata.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, removing, or reorganizing footer navigation columns and links
 * - Adjusting the oversized KromaVault watermark typography or footer spacing
 *
 * DO NOT MODIFY HERE FOR:
 * - Brand name, wordmark, tagline, support email, or social URLs (see src/config/brand.ts)
 * - SVG social icon paths (see src/components/ui/SocialIcons.tsx)
 * ============================================================================
 */

import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  SocialDiscordIcon,
  SocialInstagramIcon,
  SocialXIcon,
  SocialYouTubeIcon,
} from "@/components/ui/SocialIcons";
import { BRAND_CONFIG } from "@/config/brand";

export function EditorialFooter() {
  return (
    <footer className="mt-20 w-full border-t border-[var(--border-subtle)] pt-14 pb-28 overflow-x-clip">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 min-w-0">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Summary + Social Links underneath */}
          <div className="md:col-span-4 min-w-0 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-text-primary"
            >
              <BrandLogo className="h-5 w-5" />
              <span className="text-base font-semibold tracking-tight lowercase">
                {BRAND_CONFIG.wordmark}
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-text-muted max-w-xs">
              {BRAND_CONFIG.tagline} Verified digital avatars, creator graphics,
              and UI kits with instant commercial licensing.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <a
                href={BRAND_CONFIG.socialLinks.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="apple-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-text-muted hover:border-[var(--border-hover)] hover:text-text-primary transition-colors"
              >
                <SocialInstagramIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={BRAND_CONFIG.socialLinks.x}
                target="_blank"
                rel="noreferrer"
                aria-label="X"
                className="apple-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-text-muted hover:border-[var(--border-hover)] hover:text-text-primary transition-colors"
              >
                <SocialXIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={BRAND_CONFIG.socialLinks.youtube}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="apple-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-text-muted hover:border-[var(--border-hover)] hover:text-text-primary transition-colors"
              >
                <SocialYouTubeIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={BRAND_CONFIG.socialLinks.discord}
                target="_blank"
                rel="noreferrer"
                aria-label="Discord"
                className="apple-press inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-text-muted hover:border-[var(--border-hover)] hover:text-text-primary transition-colors"
              >
                <SocialDiscordIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* 4 Editorial Columns */}
          {/* [CONFIG]: Footer navigation columns (Categories, Store, Trust & Support, Legal) */}
          <div className="md:col-span-8 min-w-0 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
            <div className="space-y-2.5">
              <p className="font-medium text-text-primary">Categories</p>
              {/* [CONFIG]: Footer Categories column links & query targets */}
              <ul className="space-y-2 text-text-muted">
                <li>
                  <Link href="/explore" className="hover:text-text-primary">
                    All Products
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore?category=bundles"
                    className="hover:text-text-primary"
                  >
                    Bundles
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore?category=digital-avatars"
                    className="hover:text-text-primary"
                  >
                    Digital Avatars
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore?category=graphics-kits"
                    className="hover:text-text-primary"
                  >
                    Graphics &amp; Kits
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore?category=ui-templates"
                    className="hover:text-text-primary"
                  >
                    UI Kits
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore?category=ai-systems"
                    className="hover:text-text-primary"
                  >
                    AI &amp; Prompts
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore?category=freebies"
                    className="hover:text-text-primary"
                  >
                    Freebies
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-medium text-text-primary">Store</p>
              <ul className="space-y-2 text-text-muted">
                <li>
                  <Link
                    href="/explore?category=bestsellers"
                    className="hover:text-text-primary"
                  >
                    Bestsellers
                  </Link>
                </li>
                <li>
                  <Link href="/library" className="hover:text-text-primary">
                    My Downloads
                  </Link>
                </li>
                <li>
                  <Link href="/wishlist" className="hover:text-text-primary">
                    Saved Wishlist
                  </Link>
                </li>
                <li>
                  <Link href="/checkout" className="hover:text-text-primary">
                    Safe Checkout
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-medium text-text-primary">Trust &amp; Support</p>
              <ul className="space-y-2 text-text-muted">
                <li>
                  <Link href="/legal/license" className="hover:text-text-primary">
                    License Tiers
                  </Link>
                </li>
                <li>
                  <a
                    href={`mailto:${BRAND_CONFIG.supportEmail}`}
                    className="hover:text-text-primary"
                  >
                    Contact Support
                  </a>
                </li>
                <li>
                  <Link href="/account" className="hover:text-text-primary">
                    Account &amp; Sign In
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-medium text-text-primary">Legal</p>
              <ul className="space-y-2 text-text-muted">
                <li>
                  <Link href="/legal/privacy" className="hover:text-text-primary">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/legal/terms" className="hover:text-text-primary">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/legal/license" className="hover:text-text-primary">
                    Commercial Rights
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
        {/* Container-Aligned Subtle Watermark Wordmark */}
        {/* [CONFIG]: Oversized KromaVault footer watermark sizing, tracking, and opacity */}
        <div
          aria-hidden="true"
          className="mt-14 select-none overflow-hidden text-left"
        >
          <p className="text-[13.5vw] sm:text-[116px] lg:text-[156px] font-semibold tracking-[-0.04em] leading-[0.9] text-text-primary/[0.05] whitespace-nowrap">
            {BRAND_CONFIG.name}
          </p>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-text-muted">
          <p>
            © 2026 {BRAND_CONFIG.name}. Safe global digital delivery (USD &amp;
            INR).
          </p>
          <p className="font-mono text-[11px]">{BRAND_CONFIG.supportEmail}</p>
        </div>
      </div>
    </footer>
  );
}
