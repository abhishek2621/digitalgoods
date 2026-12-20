/**
 * ============================================================================
 * FILE: src/app/error.tsx
 * PURPOSE: Global Next.js App Router error boundary displaying a clean
 *          recovery screen with retry and home navigation actions.
 *
 * MODIFY THIS FILE WHEN:
 * - Customizing unexpected runtime error copy or reporting hook (e.g. Sentry)
 *
 * DO NOT MODIFY HERE FOR:
 * - 404 Not Found screens — edit src/app/not-found.tsx
 * ============================================================================
 */
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // [CONFIG]: Hook point to forward unexpected UI exceptions to Sentry/logging service
    void error;
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4 sm:px-6 py-20">
      <div className="editorial-card w-full max-w-md rounded-3xl p-8 text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10 text-accent-warm">
          <AlertTriangle className="h-5 w-5" />
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-3xl text-text-primary">
            Something interrupted this view
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            A temporary rendering issue occurred. You can retry safely without
            losing your saved cart or wishlist items.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={reset}
            className="apple-press inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="apple-press inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-surface-elevated px-5 py-2.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)]"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Store Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
