/**
 * ============================================================================
 * FILE: src/app/not-found.tsx
 * PURPOSE: Branded editorial 404 fallback page shown when a product slug,
 *          bundle slug, or route does not exist.
 *
 * MODIFY THIS FILE WHEN:
 * - Customizing 404 recovery copy or shortcut buttons
 *
 * DO NOT MODIFY HERE FOR:
 * - Navbar/footer links — edit StoreNavbar.tsx or EditorialFooter.tsx
 * ============================================================================
 */
import Link from "next/link";
import { ArrowLeft, Compass, Sparkles } from "lucide-react";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <StoreNavbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-20">
        <div className="editorial-card w-full max-w-lg rounded-3xl p-8 sm:p-10 text-center space-y-6">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-surface-elevated px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-accent-warm">
            <Sparkles className="h-3 w-3" />
            <span>Error 404 · Asset Not Found</span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-serif text-4xl sm:text-5xl text-text-primary leading-[1.08]">
              This vault item moved or doesn&apos;t exist.
            </h1>
            <p className="text-sm text-text-secondary leading-relaxed">
              The digital pack, bundle, or page you requested is unavailable.
              Explore the full marketplace to discover active creator releases.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/explore"
              className="apple-press inline-flex items-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Explore All Products</span>
            </Link>
            <Link
              href="/"
              className="apple-press inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-surface-elevated px-5 py-2.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </main>

      <EditorialFooter />
    </div>
  );
}
