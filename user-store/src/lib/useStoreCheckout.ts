/**
 * ============================================================================
 * FILE: src/lib/useStoreCheckout.ts
 * PURPOSE: Shared React hook that coordinates server-authoritative Razorpay
 *          checkout, freebie server unlocks, DB license syncing in LibraryContext,
 *          and redirect to `/library?unlocked=1` for automatic archive download.
 *
 * MODIFY THIS FILE WHEN:
 * - Customizing checkout success toasts, redirect query params, or error handling
 *
 * DO NOT MODIFY HERE FOR:
 * - Razorpay SDK script loading or `/api/payments/*` calls (see src/services/checkoutService.ts)
 * ============================================================================
 */
"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import {
  CheckoutCancelledError,
  executeStoreCheckout,
  type ExecuteCheckoutResult,
} from "@/services/checkoutService";
import type { CartItem } from "@/types/store";

interface RunCheckoutParams {
  items: CartItem[];
  buyerEmail?: string;
  buyerName?: string;
  promoCode?: string;
  preferredMethod?: "card" | "upi" | "netbanking";
  onSuccessCleanup?: (result: ExecuteCheckoutResult) => void;
}

export function useStoreCheckout() {
  const router = useRouter();
  const { user } = useAuth();
  const { currency } = useCurrency();
  const { addPurchases, syncBackendLicenses } = useLibrary();
  const { showToast } = useToast();

  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const runCheckout = useCallback(
    async ({
      items,
      buyerEmail,
      buyerName,
      promoCode,
      preferredMethod,
      onSuccessCleanup,
    }: RunCheckoutParams): Promise<boolean> => {
      setCheckoutError(null);
      setIsProcessing(true);

      try {
        const result = await executeStoreCheckout({
          items,
          currency,
          buyerEmail: buyerEmail ?? user?.email ?? "buyer@digitalgoods.space",
          buyerName: buyerName ?? user?.fullName ?? undefined,
          promoCode,
          preferredMethod,
        });

        if (result.syncFromBackend) {
          await syncBackendLicenses();
        } else {
          addPurchases(result.licenses);
        }

        onSuccessCleanup?.(result);

        if (result.mode === "backend_razorpay") {
          showToast(
            "Razorpay payment verified! Starting your download...",
            "success"
          );
        } else if (result.mode === "backend_free") {
          showToast("Free pack unlocked! Starting your download...", "success");
        } else {
          showToast(
            "Preview unlock ready (add backend/.env keys for live Razorpay)",
            "info"
          );
        }

        const params = new URLSearchParams({
          unlocked: "1",
          order: result.orderCode,
        });
        router.push(`/library?${params.toString()}`);
        return true;
      } catch (err) {
        if (err instanceof CheckoutCancelledError) {
          showToast("Payment cancelled", "info");
          return false;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Unable to complete checkout right now.";
        setCheckoutError(message);
        showToast(message, "info");
        return false;
      } finally {
        setIsProcessing(false);
      }
    },
    [
      currency,
      user,
      syncBackendLicenses,
      addPurchases,
      showToast,
      router,
    ]
  );

  return {
    runCheckout,
    isProcessing,
    checkoutError,
    clearCheckoutError: () => setCheckoutError(null),
  };
}
