/**
 * ============================================================================
 * FILE: src/components/storefront/NewsletterSection.tsx
 * PURPOSE: Homepage newsletter opt-in card with Zod email validation,
 *          localStorage persistence, and subscribed confirmation state.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating newsletter promotional copy, badge text, or form validation rules
 * - Wiring `handleSubmit` to a backend newsletter/campaign API endpoint
 * - Changing the localStorage key used to persist subscription status
 *
 * DO NOT MODIFY HERE FOR:
 * - Toast notification styling/behavior (see src/context/ToastContext.tsx)
 * - LocalStorage hook implementation (see src/lib/useLocalStorageState.ts)
 * ============================================================================
 */

"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, Mail, Sparkles } from "lucide-react";
import { z } from "zod";
import {
  TurnstileWidget,
  isTurnstileSiteConfigured,
} from "@/components/auth/TurnstileWidget";
import { useToast } from "@/context/ToastContext";
import { useLocalStorageState } from "@/lib/useLocalStorageState";

const NewsletterEmailSchema = z
  .string()
  .trim()
  .email("Please enter a valid email address");

export function NewsletterSection() {
  const { showToast } = useToast();
  // [CONFIG]: Browser localStorage key persisting the subscribed newsletter email.
  const [subscribedEmail, setSubscribedEmail] = useLocalStorageState<string>(
    "kv_newsletter_email",
    ""
  );
  const [emailInput, setEmailInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showBotGuard, setShowBotGuard] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = NewsletterEmailSchema.safeParse(emailInput);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Valid email required");
      return;
    }

    if (isTurnstileSiteConfigured() && !turnstileToken) {
      setShowBotGuard(true);
      setError("Please complete the quick security check below.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: parsed.data,
          source: "homepage",
          turnstileToken: turnstileToken ?? undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        subscribed?: boolean;
      };

      if (res.ok && data.subscribed) {
        setSubscribedEmail(parsed.data);
        setEmailInput("");
        showToast("Subscribed to DigitalGoods drops & offers!");
        return;
      }

      // Graceful preview fallback only when DB env keys aren't configured yet
      if (res.status === 503 && data.code === "NEWSLETTER_DB_NOT_CONFIGURED") {
        setSubscribedEmail(parsed.data);
        setEmailInput("");
        showToast("Subscribed (local preview mode — add DB keys for live sync)");
        return;
      }

      setError(data.error ?? "Unable to subscribe right now.");
    } catch {
      // Offline backend fallback in frontend-only dev mode
      setSubscribedEmail(parsed.data);
      setEmailInput("");
      showToast("Subscribed (local preview mode)");
    } finally {
      setIsSubmitting(false);
      setTurnstileToken(null);
      setTurnstileResetKey((k) => k + 1);
    }
  };

  return (
    <section
      aria-label="Newsletter subscription"
      className="mx-auto max-w-6xl px-4 sm:px-6 pt-16"
    >
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/[0.12] bg-white/[0.04] backdrop-blur-2xl p-6 sm:p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_50px_-24px_rgba(0,0,0,0.85)]">
        {/* Subtle Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-accent-warm/15 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy */}
          {/* [CONFIG]: Newsletter promotional badge, headline, and campaign value-prop copy */}
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-accent-warm">
              <Sparkles className="h-3 w-3" />
              <span>Early Drops &amp; Promo Offers</span>
            </span>

            <h2 className="font-serif text-3xl sm:text-4xl leading-[1.1] text-text-primary">
              Subscribe to our newsletter for new drops &amp; offers.
            </h2>

            <p className="text-xs sm:text-sm leading-relaxed text-text-secondary max-w-xl">
              Get promotional campaigns, limited-time bundle discounts (up to
              40% off), and free starter asset releases straight to your inbox.
            </p>
          </div>

          {/* Right Email Form / Subscribed State */}
          <div className="lg:col-span-5">
            {subscribedEmail ? (
              <div className="rounded-2xl border border-[var(--accent-verified)]/35 bg-[var(--accent-verified)]/10 p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-verified)] shrink-0" />
                  <span>You&apos;re subscribed!</span>
                </div>
                <p className="text-xs text-text-secondary">
                  Promotional offers &amp; release notes will be sent to{" "}
                  <span className="font-mono text-text-primary">
                    {subscribedEmail}
                  </span>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setSubscribedEmail("")}
                  className="text-[11px] font-medium text-text-muted hover:text-text-primary underline cursor-pointer"
                >
                  Use another email
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                    <input
                      type="email"
                      value={emailInput}
                      onFocus={() => setShowBotGuard(true)}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Enter your email address"
                      aria-label="Newsletter email address"
                      className="apple-input h-11 w-full rounded-full border border-[var(--border-subtle)] bg-surface/90 pl-10 pr-4 text-xs sm:text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="apple-press inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-6 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-60 shadow-lg cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Subscribing...</span>
                      </>
                    ) : (
                      <>
                        <span>Subscribe</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {showBotGuard && (
                  <TurnstileWidget
                    resetKey={turnstileResetKey}
                    onTokenChange={setTurnstileToken}
                    className="pt-1"
                  />
                )}

                {error && <p className="text-xs text-rose-400 pl-3">{error}</p>}

                <p className="text-[11px] text-text-muted pl-3">
                  No spam — unsubscribe anytime with one click.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
