/**
 * ============================================================================
 * FILE: src/components/auth/AuthRequiredState.tsx
 * PURPOSE: Reusable glassmorphism access gate displayed on protected buyer
 *          routes (/library, /wishlist, /checkout, /account) when the visitor
 *          is not signed in.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting the sign-in prompt copy, button labels, or loading skeleton state
 *
 * DO NOT MODIFY HERE FOR:
 * - Auth form fields or OAuth/OTP logic (see src/components/auth/AuthPortalClient.tsx)
 * ============================================================================
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Lock, Loader2 } from "lucide-react";
import { buildLoginUrl } from "@/lib/authRedirect";

interface AuthRequiredStateProps {
  title?: string;
  description?: string;
  isLoading?: boolean;
}

export function AuthRequiredState({
  title = "Sign in to access your account",
  description = "Sign in with Google, Phone OTP, or Email to manage your cart, saved wishlist, and digital downloads.",
  isLoading = false,
}: AuthRequiredStateProps) {
  const pathname = usePathname();
  const loginHref = buildLoginUrl(pathname);

  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-subtle)] bg-surface px-4 py-2 text-xs text-text-secondary">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-warm" />
          <span>Verifying session...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-16 sm:py-24">
      <div className="editorial-card glass-panel w-full max-w-md rounded-3xl p-7 sm:p-9 text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface-elevated text-accent-warm">
          <Lock className="h-5 w-5" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
            ACCOUNT REQUIRED
          </p>
          <h1 className="font-serif text-3xl text-text-primary">{title}</h1>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <Link
            href={loginHref}
            className="apple-press inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 shadow-lg"
          >
            <span>Sign In / Create Account</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/explore"
            className="apple-press inline-flex h-10 w-full items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-xs font-medium text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary"
          >
            Browse Storefront
          </Link>
        </div>
      </div>
    </main>
  );
}
