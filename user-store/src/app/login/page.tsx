/**
 * ============================================================================
 * FILE: src/app/login/page.tsx
 * PURPOSE: Server entry point for `/login` rendering AuthPortalClient in
 *          Sign In mode (Google OAuth, Phone OTP, and Email Magic Link UI).
 *
 * MODIFY THIS FILE WHEN:
 * - Updating `/login` route SEO metadata
 *
 * DO NOT MODIFY HERE FOR:
 * - Auth form UI, OTP verification, or Google OAuth layout — edit src/components/auth/AuthPortalClient.tsx
 * ============================================================================
 */
import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthPortalClient } from "@/components/auth/AuthPortalClient";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in with Google OAuth, Phone Number OTP, or Email to access your digital downloads and commercial license keys.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-xs text-text-muted">
          Loading sign in...
        </div>
      }
    >
      <AuthPortalClient initialMode="signin" />
    </Suspense>
  );
}
