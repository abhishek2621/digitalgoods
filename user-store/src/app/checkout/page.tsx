/**
 * ============================================================================
 * FILE: src/app/checkout/page.tsx
 * PURPOSE: Multi-currency checkout page featuring Zod buyer validation,
 *          Razorpay payment method selection, promo code application, and order simulation.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting buyer form fields, Zod validation rules, or Razorpay method options
 * - Integrating live Razorpay Checkout SDK modal and backend order verification
 *
 * DO NOT MODIFY HERE FOR:
 * - Promo code definitions or discount calculation — edit src/lib/promoCode.ts
 * - Order license key generation logic — edit src/services/checkoutService.ts
 * ============================================================================
 */
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CreditCard,
  Heart,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Tag,
  Trash2,
} from "lucide-react";
import { z } from "zod";
import { AuthRequiredState } from "@/components/auth/AuthRequiredState";
import { CurrencySelector } from "@/components/layout/CurrencySelector";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { resolveCartItemPrice } from "@/lib/formatPrice";
import {
  calculateScopedPromoTotals,
  isItemEligibleForPromoDiscount,
  type PromoDiscount,
} from "@/lib/promoCode";
import { useStoreCheckout } from "@/lib/useStoreCheckout";
import { previewPromoCodeOnServer } from "@/services/checkoutService";

// [CONFIG]: Zod validation schema for buyer name & license delivery email
const CheckoutSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name"),
  email: z.string().trim().email("Please enter a valid delivery email"),
});

type RazorpayMethod = "card" | "upi" | "netbanking";

export default function CheckoutPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { items, removeItem, clearCart } = useCart();
  const { currency, format } = useCurrency();
  const { addToWishlist } = useLibrary();
  const { showToast } = useToast();
  const {
    runCheckout,
    isProcessing: isSubmitting,
    checkoutError,
    clearCheckoutError,
  } = useStoreCheckout();

  const [fullName, setFullName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const activeFullName = fullName ?? user?.fullName ?? "";
  const activeEmail = email ?? user?.email ?? "";
  // [CONFIG]: Default payment method falls back to UPI for INR buyers and Card globally
  const [paymentMethod, setPaymentMethod] = useState<RazorpayMethod>(
    currency === "INR" ? "upi" : "card"
  );
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoDiscount | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isCheckingPromo, setIsCheckingPromo] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { discount, finalTotal } = calculateScopedPromoTotals({
    items,
    currency,
    promo: appliedPromo,
  });

  const handleApplyPromo = async () => {
    setPromoError(null);
    if (items.length === 0) return;

    setIsCheckingPromo(true);
    try {
      const matched = await previewPromoCodeOnServer({
        promoCode: promoInput,
        currency,
        items: items.map((i) => ({
          itemId: i.itemId,
          licenseTier: i.licenseTier,
        })),
      });
      setAppliedPromo(matched);
      showToast(`${matched.label} applied!`);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(
        err instanceof Error
          ? err.message
          : "Promo code cannot be applied to items in your cart."
      );
    } finally {
      setIsCheckingPromo(false);
    }
  };

  const handleRemoveCartItem = (itemId: string) => {
    removeItem(itemId);
    if (
      appliedPromo?.scope === "selected" &&
      appliedPromo.eligibleItemIds.filter((id) => id !== itemId).length === 0
    ) {
      setAppliedPromo(null);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    clearCheckoutError();

    const parsed = CheckoutSchema.safeParse({
      fullName: activeFullName,
      email: activeEmail,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Invalid checkout details");
      return;
    }

    if (items.length === 0) {
      setErrorMsg("Your cart is empty.");
      return;
    }

    await runCheckout({
      items,
      buyerName: parsed.data.fullName,
      buyerEmail: parsed.data.email,
      promoCode: appliedPromo?.code,
      preferredMethod: paymentMethod,
      onSuccessCleanup: clearCart,
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreNavbar />
        <AuthRequiredState
          isLoading={isAuthLoading}
          title="Sign in to complete checkout"
          description="Sign in so your payment receipt, commercial license keys, and encrypted download links stay safely linked to your account."
        />
        <EditorialFooter />
        <CartDrawer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Continue browsing
            </Link>
            <h1 className="font-serif text-4xl text-text-primary">
              Safe Digital Checkout
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Powered by Razorpay — pay globally in your supported currency with
              instant encrypted download &amp; license delivery.
            </p>
          </div>

          <CurrencySelector variant="pill" />
        </div>

        {items.length === 0 ? (
          <div className="editorial-card rounded-2xl p-10 text-center space-y-4">
            <p className="text-base font-medium text-text-primary">
              Your cart is currently empty.
            </p>
            <p className="text-xs text-text-muted">
              Browse digital avatars, graphics, or bundles to add items.
            </p>
            <Link
              href="/explore"
              className="apple-press inline-flex items-center rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)]"
            >
              Explore All Products
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleCheckout}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Left Billing & Razorpay Method UI */}
            <div className="lg:col-span-7 space-y-6">
              <div className="editorial-card rounded-2xl p-6 space-y-4">
                <h2 className="text-sm font-semibold text-text-primary">
                  1. Buyer &amp; License Delivery Details
                </h2>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs text-text-secondary mb-1.5"
                    >
                      Full Name (for License Certificate)
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      value={activeFullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="apple-input h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="block text-xs text-text-secondary mb-1.5"
                    >
                      Delivery Email
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={activeEmail}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="apple-input h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="editorial-card rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-text-primary">
                    2. Razorpay Payment Method
                  </h2>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-surface-elevated px-2.5 py-0.5 font-mono text-[10px] text-accent-warm">
                    RAZORPAY GLOBAL
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* [CONFIG]: Razorpay payment method cards shown in checkout */}
                  {[
                    {
                      id: "card" as const,
                      label: "Global & Indian Cards",
                      sub: "Visa, Mastercard, Amex, RuPay",
                      icon: CreditCard,
                    },
                    {
                      id: "upi" as const,
                      label: "UPI / QR (INR)",
                      sub: "GPay, PhonePe, Paytm, BHIM",
                      icon: Smartphone,
                    },
                    {
                      id: "netbanking" as const,
                      label: "Netbanking & Wallets",
                      sub: "Razorpay Supported Banks",
                      icon: Building2,
                    },
                  ].map((option) => {
                    const Icon = option.icon;
                    const active = paymentMethod === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setPaymentMethod(option.id)}
                        className={cn(
                          "apple-press rounded-xl border p-3.5 text-left cursor-pointer space-y-1.5",
                          active
                            ? "border-text-primary bg-surface-elevated"
                            : "border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
                        )}
                      >
                        <Icon className="h-4 w-4 text-text-primary" />
                        <p className="text-xs font-semibold text-text-primary">
                          {option.label}
                        </p>
                        <p className="text-[11px] text-text-muted leading-tight">
                          {option.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-text-muted leading-relaxed">
                  International buyers can pay via{" "}
                  <span className="text-text-primary">
                    Razorpay International Cards
                  </span>{" "}
                  in USD, EUR, GBP, AED, SGD, AUD, CAD, or INR. Indian buyers
                  can also use UPI &amp; Netbanking. (Frontend preview unlocks
                  your Library immediately; live Razorpay Checkout + webhook
                  verification connects in Backend Phase.)
                </p>
              </div>
            </div>

            {/* Right Order Summary */}
            <div className="lg:col-span-5">
              <div className="editorial-card rounded-2xl p-6 space-y-5">
                <h2 className="text-sm font-semibold text-text-primary">
                  Order Summary ({items.length})
                </h2>

                <div className="space-y-3 divide-y divide-[var(--border-subtle)]">
                  {items.map((item) => {
                    const unitPrice = resolveCartItemPrice(item, currency);
                    return (
                      <div
                        key={item.itemId}
                        className="pt-3 first:pt-0 space-y-2"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
                            <Image
                              src={item.thumbnailUrl}
                              alt={item.title}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-text-primary truncate">
                              {item.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <p className="font-mono text-[10px] uppercase text-text-muted">
                                {item.licenseTier} license
                              </p>
                              {isItemEligibleForPromoDiscount(
                                item.itemId,
                                appliedPromo
                              ) && (
                                <span className="rounded-full bg-[var(--accent-verified)]/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-[var(--accent-verified)]">
                                  -{appliedPromo?.percentOff}% PROMO
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="font-mono text-sm font-bold text-accent-warm">
                            {format(unitPrice)}
                          </span>
                        </div>
                        <div className="flex items-center justify-end gap-3 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              addToWishlist(item.itemId);
                              handleRemoveCartItem(item.itemId);
                              showToast(`Moved "${item.title}" to Wishlist`);
                            }}
                            className="apple-press inline-flex items-center gap-1 text-text-secondary hover:text-text-primary cursor-pointer"
                          >
                            <Heart className="h-3 w-3 text-rose-400" />
                            <span>Move to Wishlist</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleRemoveCartItem(item.itemId);
                              showToast("Removed from cart", "info");
                            }}
                            className="apple-press inline-flex items-center gap-1 text-text-muted hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" />
                        {/* [CONFIG]: Promo code input hint (valid codes are managed in src/lib/promoCode.ts) */}
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="Promo code (e.g. LAUNCH20)"
                          className="apple-input h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated pl-8 pr-3 font-mono text-xs uppercase text-text-primary placeholder:normal-case placeholder:font-sans placeholder:text-text-muted focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isCheckingPromo}
                        onClick={handleApplyPromo}
                        className="apple-press h-9 rounded-xl border border-[var(--border-subtle)] bg-surface-elevated px-3.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)] cursor-pointer disabled:opacity-50"
                      >
                        {isCheckingPromo ? "Checking..." : "Apply"}
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[11px] text-rose-400">{promoError}</p>
                    )}
                  </div>

                  {appliedPromo && discount > 0 && (
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--accent-verified)]">
                      <span className="min-w-0 truncate">
                        {appliedPromo.label}
                        {appliedPromo.scope === "selected"
                          ? ` (${appliedPromo.eligibleItemIds.length} eligible item${
                              appliedPromo.eligibleItemIds.length === 1 ? "" : "s"
                            })`
                          : ""}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono">-{format(discount)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedPromo(null);
                            setPromoError(null);
                          }}
                          className="text-[10px] underline text-text-muted hover:text-text-primary cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-text-secondary">
                      Total ({currency})
                    </span>
                    <span className="font-serif text-3xl sm:text-4xl font-semibold text-text-primary">
                      {format(finalTotal)}
                    </span>
                  </div>
                </div>

                {(errorMsg || checkoutError) && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
                    {errorMsg ?? checkoutError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="apple-press flex w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 py-3 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-50 shadow-lg cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isSubmitting
                      ? "Verifying Razorpay & Unlocking..."
                      : `Pay with Razorpay (${format(finalTotal)})`}
                  </span>
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-verified)]" />
                  <span>
                    Razorpay Verified · Global Cards &amp; Instant Zip
                  </span>
                </div>
              </div>
            </div>
          </form>
        )}
      </main>

      <EditorialFooter />
      <CartDrawer />
    </div>
  );
}
