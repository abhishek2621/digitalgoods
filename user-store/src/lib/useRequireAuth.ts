/**
 * ============================================================================
 * FILE: src/lib/useRequireAuth.ts
 * PURPOSE: Reusable client hook that enforces mandatory buyer login before
 *          performing protected actions (Add to Cart, Wishlist, Freebies, Buy Now)
 *          and smoothly redirects back to the current page after sign-in.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the unauthenticated prompt toast behavior or redirect target
 *
 * DO NOT MODIFY HERE FOR:
 * - Server/API session verification (see src/context/AuthContext.tsx & backend/)
 * ============================================================================
 */
"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { buildLoginUrl } from "@/lib/authRedirect";

export function useRequireAuth() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { showToast } = useToast();

  const requireAuth = useCallback(
    (promptMessage = "Please sign in to continue"): boolean => {
      if (user) return true;

      if (isLoading) {
        showToast("Checking your account session...", "info");
        return false;
      }

      showToast(promptMessage, "info");
      const currentPath =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/";
      router.push(buildLoginUrl(currentPath));
      return false;
    },
    [user, isLoading, showToast, router]
  );

  return { user, isAuthLoading: isLoading, requireAuth };
}
