/**
 * ============================================================================
 * FILE: src/components/layout/LegalPageTemplate.tsx
 * PURPOSE: Shared editorial page layout for legal documentation routes
 *          (Privacy Policy, Terms of Service, Commercial License Tiers).
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the shared legal document layout, typography, or header/footer shell
 * - Adding global legal page elements (e.g., print button or table of contents)
 *
 * DO NOT MODIFY HERE FOR:
 * - Individual legal page copy or section content (see src/app/legal/license, privacy, terms)
 * - Navbar or footer links (see src/components/layout/StoreNavbar.tsx and EditorialFooter.tsx)
 * ============================================================================
 */

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { CartDrawer } from "@/components/storefront/CartDrawer";

interface LegalSection {
  heading: string;
  body: string[];
}

interface LegalPageTemplateProps {
  eyebrow: string;
  title: string;
  updatedAt: string;
  sections: LegalSection[];
}

export function LegalPageTemplate({
  eyebrow,
  title,
  updatedAt,
  sections,
}: LegalPageTemplateProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
        <div className="space-y-3 border-b border-[var(--border-subtle)] pb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to storefront
          </Link>
          <p className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
            {eyebrow} · UPDATED {updatedAt}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-text-primary">
            {title}
          </h1>
        </div>

        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-2.5">
              <h2 className="font-serif text-2xl text-text-primary">
                {section.heading}
              </h2>
              {section.body.map((para) => (
                <p
                  key={para}
                  className="text-sm sm:text-base leading-relaxed text-text-secondary"
                >
                  {para}
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>

      <EditorialFooter />
      <CartDrawer />
    </div>
  );
}
