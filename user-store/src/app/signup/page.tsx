/**
 * ============================================================================
 * FILE: src/app/signup/page.tsx
 * PURPOSE: Server entry point for `/signup` rendering AuthPortalClient in
 *          Create Account mode (Google OAuth, Phone OTP, and Email Magic Link UI).
 *
 * MODIFY THIS FILE WHEN:
 * - Updating `/signup` route SEO metadata
 *
 * DO NOT MODIFY HERE FOR:
 * - Auth form UI, OTP verification, or Google OAuth layout — edit src/components/auth/AuthPortalClient.tsx
 * ============================================================================
 */
import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthPortalClient } from "@/components/auth/AuthPortalClient";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create your creator vault account using Google OAuth, Phone Number OTP, or Email.",
};

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-xs text-text-muted">
          Loading sign up...
        </div>
      }
    >
      <AuthPortalClient initialMode="signup" />
    </Suspense>
  );
}
