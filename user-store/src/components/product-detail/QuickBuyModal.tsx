/**
 * ============================================================================
 * FILE: src/components/product-detail/QuickBuyModal.tsx
 * PURPOSE: Portal-rendered Razorpay express checkout modal for single-item
 *          instant unlock. Persists buyer email in localStorage, validates
 *          input with Zod, applies promo codes, and simulates instant purchase.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating express checkout fields, email validation schema, or promo UI
 * - Changing simulated payment method options or buyer email persistence key
 * - Adjusting modal portal target or post-purchase Library redirect URL
 *
 * DO NOT MODIFY HERE FOR:
 * - Order/license key generation logic — see src/services/checkoutService.ts
 * - Promo code definitions and discount math — see src/lib/promoCode.ts
 * - Multi-item cart drawer checkout — see src/components/storefront/CartDrawer.tsx
 * ============================================================================
 */
"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Tag,
  X,
} from "lucide-react";
import { z } from "zod";
import { CurrencySelector } from "@/components/layout/CurrencySelector";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { formatPrice, resolveTierPrice } from "@/lib/formatPrice";
import {
  calculateScopedPromoTotals,
  type PromoDiscount,
} from "@/lib/promoCode";
import { useEscapeKey } from "@/lib/useEscapeKey";
import { useLocalStorageState } from "@/lib/useLocalStorageState";
import { useStoreCheckout } from "@/lib/useStoreCheckout";
import { previewPromoCodeOnServer } from "@/services/checkoutService";
import type { LicenseTier, ProductPricing } from "@/types/store";

const EmailSchema = z
  .string()
  .trim()
  .email("Enter a valid email for your license key");

interface QuickBuyModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemType: "product" | "bundle";
  slug: string;
  title: string;
  thumbnailUrl: string;
  pricing: ProductPricing;
  selectedTier: LicenseTier;
  onSelectTier: (tier: LicenseTier) => void;
}

export function QuickBuyModal({
  isOpen,
  onClose,
  itemId,
  itemType,
  slug,
  title,
  thumbnailUrl,
  pricing,
  selectedTier,
  onSelectTier,
}: QuickBuyModalProps) {
  const { user } = useAuth();
  const { currency, formatProductPrice } = useCurrency();
  const { showToast } = useToast();
  const {
    runCheckout,
    isProcessing: isSubmitting,
    checkoutError,
    clearCheckoutError,
  } = useStoreCheckout();

  // [CONFIG]: Express checkout buyer email persistence in localStorage (key: "kv_buyer_email")
  const [savedEmail, setSavedEmail] = useLocalStorageState<string>(
    "kv_buyer_email",
    ""
  );
  const [emailInput, setEmailInput] = useState<string | null>(null);
  // [CONFIG]: Default Razorpay simulated payment method ("upi" for INR, "card" otherwise)
  const [paymentMethod, setPaymentMethod] = useState<
    "card" | "upi" | "netbanking"
  >(currency === "INR" ? "upi" : "card");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoDiscount | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isCheckingPromo, setIsCheckingPromo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEscapeKey(isOpen, onClose);

  if (!isOpen || typeof document === "undefined") return null;

  const activeEmail = emailInput ?? (savedEmail || user?.email || "");
  const rawPriceUsd = resolveTierPrice(pricing, "USD", selectedTier);
  const rawPriceInr = resolveTierPrice(pricing, "INR", selectedTier);

  const singleItemTotalsUsd = calculateScopedPromoTotals({
    items: [
      { itemId, unitPriceUsd: rawPriceUsd, unitPriceInr: rawPriceInr },
    ],
    currency: "USD",
    promo: appliedPromo,
  });
  const singleItemTotalsInr = calculateScopedPromoTotals({
    items: [
      { itemId, unitPriceUsd: rawPriceUsd, unitPriceInr: rawPriceInr },
    ],
    currency: "INR",
    promo: appliedPromo,
  });
  const singleItemTotalsCurrent = calculateScopedPromoTotals({
    items: [
      { itemId, unitPriceUsd: rawPriceUsd, unitPriceInr: rawPriceInr },
    ],
    currency,
    promo: appliedPromo,
  });

  const finalUsd = singleItemTotalsUsd.finalTotal;
  const finalInr = singleItemTotalsInr.finalTotal;
  const finalCurrent = singleItemTotalsCurrent.finalTotal;
  const displayFinal = formatPrice(finalCurrent, currency);

  const handleApplyPromo = async () => {
    setPromoError(null);
    setIsCheckingPromo(true);
    try {
      const matched = await previewPromoCodeOnServer({
        promoCode: promoInput,
        currency,
        items: [{ itemId, licenseTier: selectedTier }],
      });
      setAppliedPromo(matched);
      showToast(`${matched.label} applied!`);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(
        err instanceof Error
          ? err.message
          : "Promo code is not valid for this item."
      );
    } finally {
      setIsCheckingPromo(false);
    }
  };

  const handleExpressUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearCheckoutError();

    const parsed = EmailSchema.safeParse(activeEmail);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Valid email required");
      return;
    }

    setSavedEmail(parsed.data);

    // [CONFIG]: Runs server-authoritative Razorpay Standard Checkout (with local preview fallback if env keys are unconfigured)
    await runCheckout({
      buyerEmail: parsed.data,
      promoCode: appliedPromo?.code,
      preferredMethod: paymentMethod,
      items: [
        {
          itemId,
          itemType,
          slug,
          title,
          thumbnailUrl,
          licenseTier: selectedTier,
          unitPriceUsd: finalUsd,
          unitPriceInr: finalInr,
        },
      ],
      onSuccessCleanup: onClose,
    });
  };

  // [CONFIG]: Portal target — renders express checkout dialog directly into document.body
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Express Buy ${title}`}
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-md"
      />

      <div className="animate-modal-in glass-panel relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-glass-strong)] p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-4">
        <div className="mx-auto h-1 w-10 rounded-full bg-white/20 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-accent-warm">
              RAZORPAY EXPRESS CHECKOUT
            </p>
            <h3 className="font-serif text-2xl text-text-primary mt-0.5">
              Instant Secure Unlock
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close express buy"
            className="apple-press rounded-full p-1.5 text-text-muted hover:bg-surface hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Item Preview + Currency Dropdown */}
        <div className="editorial-card flex items-center justify-between gap-3 rounded-2xl p-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
              <Image
                src={thumbnailUrl}
                alt={title}
                fill
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-primary truncate">
                {title}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-base font-bold text-accent-warm">
                  {displayFinal}
                </span>
                {appliedPromo && (
                  <span className="font-mono text-xs text-text-muted line-through">
                    {formatProductPrice(pricing, selectedTier)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <CurrencySelector variant="pill" />
        </div>

        {/* License Quick Switch */}
        <div className="grid grid-cols-2 gap-2">
          {(["personal", "commercial"] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => onSelectTier(tier)}
              className={cn(
                "apple-press rounded-2xl border px-3 py-2 text-left cursor-pointer",
                selectedTier === tier
                  ? "border-text-primary bg-surface-elevated shadow-sm"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
              )}
            >
              <p className="text-[11px] font-semibold capitalize text-text-primary">
                {tier}
              </p>
              <p className="font-mono text-sm font-bold text-text-primary mt-0.5">
                {formatProductPrice(pricing, tier)}
              </p>
            </button>
          ))}
        </div>

        <form onSubmit={handleExpressUnlock} className="space-y-3.5">
          <div>
            <label
              htmlFor="express-buy-email"
              className="block text-xs text-text-secondary mb-1.5"
            >
              Delivery &amp; License Email
            </label>
            <input
              id="express-buy-email"
              type="email"
              value={activeEmail}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="you@domain.com"
              className="apple-input h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
            />
          </div>

          {/* Promo Code */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. LAUNCH20)"
                  className="apple-input h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-surface pl-8 pr-3 font-mono text-xs uppercase text-text-primary placeholder:normal-case placeholder:font-sans placeholder:text-text-muted focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={isCheckingPromo}
                onClick={handleApplyPromo}
                className="apple-press h-9 rounded-xl border border-[var(--border-subtle)] bg-surface px-3.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)] cursor-pointer disabled:opacity-50"
              >
                {isCheckingPromo ? "Checking..." : "Apply"}
              </button>
            </div>
            {appliedPromo && (
              <div className="flex items-center justify-between text-[11px] text-[var(--accent-verified)]">
                <span>{appliedPromo.label} applied</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo(null);
                    setPromoError(null);
                  }}
                  className="underline text-text-muted hover:text-text-primary cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}
            {promoError && (
              <p className="text-[11px] text-rose-400">{promoError}</p>
            )}
          </div>

          {/* Razorpay Supported Payment Methods */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "card" as const, label: "Cards", icon: CreditCard },
              { id: "upi" as const, label: "UPI / QR", icon: Smartphone },
              {
                id: "netbanking" as const,
                label: "Banks",
                icon: Building2,
              },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={cn(
                    "apple-press flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium cursor-pointer",
                    paymentMethod === m.id
                      ? "border-text-primary bg-surface-elevated text-text-primary"
                      : "border-[var(--border-subtle)] text-text-muted hover:text-text-primary"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {(error || checkoutError) && (
            <p className="text-xs text-rose-400">{error ?? checkoutError}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="apple-press flex w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 py-3 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-60 cursor-pointer shadow-lg"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span>
              {isSubmitting
                ? "Verifying Razorpay..."
                : `Pay with Razorpay (${displayFinal})`}
            </span>
          </button>

          <div className="flex items-center justify-between text-[11px] text-text-muted pt-0.5">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-verified)]" />
              Powered by Razorpay · Global Cards &amp; UPI
            </span>
            <Link
              href="/checkout"
              onClick={onClose}
              className="underline hover:text-text-primary"
            >
              Full checkout
            </Link>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
