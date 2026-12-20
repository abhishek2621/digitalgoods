/**
 * ============================================================================
 * FILE: src/app/account/page.tsx
 * PURPOSE: Dedicated Buyer Account & Security page (`/account`) showing
 *          authenticated user info, verified login providers, quick links
 *          to My Downloads & Saved Wishlist, and single/all-device Sign Out.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding profile settings, connected provider details, or security controls
 *
 * DO NOT MODIFY HERE FOR:
 * - Login/Signup forms (see src/components/auth/AuthPortalClient.tsx)
 * - Digital downloads & license keys (see src/app/library/page.tsx)
 * ============================================================================
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FolderLock,
  Heart,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import { AuthRequiredState } from "@/components/auth/AuthRequiredState";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";

export default function AccountPage() {
  const { user, isLoading, logout, logoutAll } = useAuth();
  const { purchases, wishlistIds } = useLibrary();
  const { showToast } = useToast();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const displayInitial = (
    user?.fullName?.trim()[0] ||
    user?.email?.trim()[0] ||
    "K"
  ).toUpperCase();

  const providerLabel =
    user?.providers && user.providers.length > 0
      ? user.providers
          .map((p) => (p === "phone" ? "Phone OTP" : p.charAt(0).toUpperCase() + p.slice(1)))
          .join(" · ")
      : "Verified Session";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      {!user ? (
        <AuthRequiredState
          isLoading={isLoading}
          title="Sign in to view your account"
          description="Access your profile details, security settings, saved wishlist, and unlocked digital downloads."
        />
      ) : (
        <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
          {/* Header */}
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
              BUYER ACCOUNT
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-text-primary">
              Account &amp; Security
            </h1>
            <p className="text-sm text-text-secondary">
              Manage your verified identity, downloads, saved items, and active
              sessions.
            </p>
          </div>

          {/* Profile Info Card */}
          <section className="editorial-card rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-accent-warm/45 bg-accent-warm/15 font-mono text-lg font-bold text-accent-warm">
                {displayInitial}
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-[#161615] bg-[var(--accent-verified)]"
                />
              </div>
              <div className="space-y-1 min-w-0">
                <p className="text-lg font-semibold text-text-primary truncate">
                  {user.fullName || "Vault Member"}
                </p>
                <p className="text-xs font-mono text-text-secondary truncate">
                  {user.email ?? user.phone ?? "Authenticated Buyer"}
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-verified)]/30 bg-[var(--accent-verified)]/10 px-2.5 py-0.5 text-[10px] font-mono text-[var(--accent-verified)]">
                  <ShieldCheck className="h-3 w-3" />
                  {providerLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-text-muted shrink-0">
              <User className="h-3.5 w-3.5" />
              <span className="uppercase">{user.role} Account</span>
            </div>
          </section>

          {/* Quick Vault Shortcuts */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              href="/library"
              className="editorial-card editorial-card-interactive rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-surface-elevated text-accent-warm">
                  <FolderLock className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    My Downloads &amp; Licenses
                  </p>
                  <p className="text-xs text-text-muted">
                    {purchases.length} unlocked{" "}
                    {purchases.length === 1 ? "pack" : "packs"}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-text-muted" />
            </Link>

            <Link
              href="/wishlist"
              className="editorial-card editorial-card-interactive rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-surface-elevated text-rose-400">
                  <Heart className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    Saved Wishlist
                  </p>
                  <p className="text-xs text-text-muted">
                    {wishlistIds.length} saved{" "}
                    {wishlistIds.length === 1 ? "item" : "items"}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-text-muted" />
            </Link>
          </section>

          {/* Session & Logout Controls */}
          <section className="editorial-card rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-text-primary">
                Session &amp; Security
              </h2>
              <p className="text-xs text-text-secondary">
                Your session uses HttpOnly encrypted cookies. Sign out anytime on
                shared devices.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isSigningOut}
                onClick={async () => {
                  setIsSigningOut(true);
                  await logout();
                  setIsSigningOut(false);
                  showToast("Signed out cleanly");
                }}
                className="apple-press inline-flex h-10 items-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/10 px-5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>

              <button
                type="button"
                disabled={isSigningOut}
                onClick={async () => {
                  setIsSigningOut(true);
                  await logoutAll();
                  setIsSigningOut(false);
                  showToast("Signed out from all devices");
                }}
                className="apple-press inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-surface px-5 text-xs font-medium text-text-secondary hover:border-[var(--border-hover)] hover:text-text-primary cursor-pointer disabled:opacity-50"
              >
                <span>Sign Out All Devices</span>
              </button>
            </div>
          </section>
        </main>
      )}

      <EditorialFooter />
      <CartDrawer />
    </div>
  );
}
