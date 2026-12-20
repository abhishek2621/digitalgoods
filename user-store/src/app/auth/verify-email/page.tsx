/**
 * ============================================================================
 * FILE: src/app/auth/verify-email/page.tsx
 * PURPOSE: Scanner-safe Magic Link confirmation page. Exchanges Supabase email
 *          `token_hash` via an explicit user-triggered POST request so automated
 *          email link scanners cannot consume one-time login tokens on GET.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting email magic-link confirmation copy or post-login destination
 *
 * DO NOT MODIFY HERE FOR:
 * - Token verification API logic — edit backend/src/routes/email.ts
 * ============================================================================
 */
"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { sanitizeNextPath } from "@/lib/authRedirect";
import { verifyEmailMagicLink } from "@/services/authService";

const subscribeNoop = () => () => {};
const getWindowHash = () => window.location.hash;
const getServerHash = () => "";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();
  const { showToast } = useToast();

  const rawHash = useSyncExternalStore(
    subscribeNoop,
    getWindowHash,
    getServerHash
  );
  const hashParams = new URLSearchParams(
    rawHash.startsWith("#") ? rawHash.slice(1) : rawHash
  );

  const tokenHash = searchParams.get("token_hash") ?? "";
  const accessToken = hashParams.get("access_token") ?? "";
  const refreshToken = hashParams.get("refresh_token") ?? "";
  const hasValidToken = Boolean(tokenHash || (accessToken && refreshToken));

  const rawType = searchParams.get("type") ?? hashParams.get("type");
  const verifyType: "magiclink" | "email" | "signup" =
    rawType === "signup" || rawType === "email" ? rawType : "magiclink";
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/");

  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!hasValidToken) {
      setError("Verification link is missing login credentials.");
      return;
    }

    setError(null);
    setIsVerifying(true);
    try {
      const { user } = await verifyEmailMagicLink(
        tokenHash
          ? { tokenHash, type: verifyType }
          : { accessToken, refreshToken, type: verifyType }
      );
      setUser(user);
      showToast("Signed in securely!");
      router.push(nextPath);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Magic link expired or invalid. Please request a new one."
      );
      setIsVerifying(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-16">
      <div className="editorial-card glass-panel w-full max-w-md rounded-3xl p-7 sm:p-8 text-center space-y-5">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface-elevated">
          <BrandLogo className="h-5 w-5 text-text-primary" />
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-3xl text-text-primary">
            Confirm your email sign-in
          </h1>
          <p className="text-xs text-text-secondary leading-relaxed">
            Click below to verify your one-time magic link and open your encrypted
            vault.
          </p>
        </div>

        {!hasValidToken ? (
          <div className="space-y-3">
            <p className="text-xs text-rose-400">
              Invalid or incomplete verification URL.
            </p>
            <Link
              href="/login"
              className="apple-press inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)]"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="button"
              onClick={handleConfirm}
              disabled={isVerifying}
              className="apple-press flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying Magic Link...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Verify &amp; Open Vault</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        )}

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted pt-2 border-t border-[var(--border-subtle)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-verified)]" />
          Protected against email scanner pre-consumption
        </p>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <Suspense
        fallback={
          <main className="flex-1 flex items-center justify-center text-xs text-text-muted">
            Preparing verification...
          </main>
        }
      >
        <VerifyEmailContent />
      </Suspense>
      <EditorialFooter />
    </div>
  );
}
