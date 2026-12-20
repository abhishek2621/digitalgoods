/**
 * ============================================================================
 * FILE: src/components/layout/StoreNavbar.tsx
 * PURPOSE: Sticky top navigation bar featuring a clean mobile menu drawer,
 *          brand logo, desktop category links, and an auth-aware frosted
 *          utility capsule:
 *          - Guest visitors see Search (⌘K), Currency, and Sign In.
 *          - Signed-in buyers unlock Wishlist, Cart, and a unified Account menu
 *            (User Info, Downloads & Licenses, Saved Wishlist, Account & Security,
 *            and Sign Out) — with no standalone Library button.
 *
 * MODIFY THIS FILE WHEN:
 * - Reordering, adding, or renaming category navigation links
 * - Adjusting navbar utility capsule actions, account menu items, or mobile drawer sections
 *
 * DO NOT MODIFY HERE FOR:
 * - Currency dropdown list (see src/components/layout/CurrencySelector.tsx)
 * - Global brand wordmark/logo SVG (see src/config/brand.ts and src/components/ui/BrandLogo.tsx)
 * ============================================================================
 */

"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  FolderLock,
  Heart,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { CurrencySelector } from "@/components/layout/CurrencySelector";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { BRAND_CONFIG } from "@/config/brand";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLibrary } from "@/context/LibraryContext";
import { useSpotlight } from "@/context/SpotlightContext";
import { useToast } from "@/context/ToastContext";
import { buildLoginUrl } from "@/lib/authRedirect";
import { cn } from "@/lib/cn";
import { useEscapeKey } from "@/lib/useEscapeKey";
import type { CatalogFilter } from "@/types/store";

// [CONFIG]: Desktop top-navbar category links order and display labels.
const NAV_CATEGORY_LINKS: {
  id: CatalogFilter;
  label: string;
}[] = [
  { id: "bundles", label: "Bundles" },
  { id: "digital-avatars", label: "Avatars" },
  { id: "graphics-kits", label: "Graphics" },
  { id: "ui-templates", label: "UI Kits" },
  { id: "ai-systems", label: "AI & Prompts" },
  { id: "bestsellers", label: "Bestsellers" },
  { id: "freebies", label: "Freebies" },
];

interface StoreNavbarProps {
  activeFilter?: CatalogFilter;
  onSelectCategory?: (filter: CatalogFilter) => void;
  showScrollProgress?: boolean;
}

export function StoreNavbar({
  activeFilter,
  onSelectCategory,
  showScrollProgress = false,
}: StoreNavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { items, openDrawer, closeDrawer } = useCart();
  const { purchases, wishlistIds, openWishlistDrawer, closeWishlistDrawer } =
    useLibrary();
  const { openSpotlight } = useSpotlight();
  const { showToast } = useToast();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const loginHref = buildLoginUrl(pathname);

  useEscapeKey(isMobileMenuOpen, () => setIsMobileMenuOpen(false));
  useEscapeKey(isAccountMenuOpen, () => setIsAccountMenuOpen(false));

  useEffect(() => {
    if (!isAccountMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isAccountMenuOpen]);

  const userInitial = (
    user?.fullName?.trim()[0] ||
    user?.email?.trim()[0] ||
    "K"
  ).toUpperCase();

  const providerSummary =
    user?.providers && user.providers.length > 0
      ? user.providers
          .map((p) => (p === "phone" ? "Phone OTP" : p.charAt(0).toUpperCase() + p.slice(1)))
          .join(" · ")
      : "Verified Account";

  useEffect(() => {
    if (!showScrollProgress) return;
    const handleScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.round((window.scrollY / total) * 100)));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [showScrollProgress]);

  const handleCategoryClick = (filter: CatalogFilter) => {
    setIsMobileMenuOpen(false);
    if (onSelectCategory) {
      onSelectCategory(filter);
      return;
    }
    const target = filter === "all" ? "/explore" : `/explore?category=${filter}`;
    router.push(target);
  };

  const handleSignOut = async () => {
    setIsAccountMenuOpen(false);
    setIsMobileMenuOpen(false);
    closeDrawer();
    closeWishlistDrawer();
    await logout();
    showToast("Signed out cleanly");
  };

  return (
    <header className="sticky top-0 z-30 w-full max-w-full border-b border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-2xl backdrop-saturate-180">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 min-w-0">
        {/* Left: Mobile Menu Button + Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              closeDrawer();
              closeWishlistDrawer();
              setIsMobileMenuOpen(true);
            }}
            aria-label="Open navigation menu"
            className="lg:hidden apple-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface/80 text-text-primary hover:border-[var(--border-hover)] cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Link
            href="/"
            onClick={() => {
              setIsMobileMenuOpen(false);
              if (onSelectCategory) onSelectCategory("all");
            }}
            className="apple-press flex items-center gap-2 sm:gap-2.5 text-text-primary hover:opacity-90 shrink-0"
          >
            <BrandLogo className="h-5 w-5 sm:h-6 sm:w-6 text-text-primary" />
            <span className="text-sm sm:text-base font-semibold tracking-tight lowercase">
              {BRAND_CONFIG.wordmark}
            </span>
          </Link>
        </div>

        {/* Center Category Links (Desktop) */}
        <nav
          aria-label="Primary categories"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-xs font-medium whitespace-nowrap"
        >
          {NAV_CATEGORY_LINKS.map((link) => {
            const isActive = activeFilter === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleCategoryClick(link.id)}
                className={cn(
                  "transition-colors cursor-pointer",
                  isActive
                    ? "text-text-primary font-semibold"
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Frosted Utility Capsule */}
        <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-surface/80 backdrop-blur-2xl p-1 shadow-lg shrink-0">
          <button
            type="button"
            onClick={openSpotlight}
            aria-label="Search marketplace (⌘K)"
            className="apple-press inline-flex h-8 w-8 sm:w-auto items-center justify-center gap-1.5 rounded-full sm:px-3 text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline font-mono text-[10px] text-text-muted">
              ⌘K
            </span>
          </button>

          <span
            aria-hidden="true"
            className="hidden lg:inline-block h-4 w-px bg-[var(--border-subtle)]"
          />

          <div className="hidden lg:block">
            <CurrencySelector variant="navbar" />
          </div>

          {user ? (
            <>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-4 w-px bg-[var(--border-subtle)]"
              />

              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  openWishlistDrawer();
                }}
                aria-label="Open wishlist"
                className="apple-press relative inline-flex h-8 items-center gap-1 rounded-full px-1.5 sm:px-2 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
              >
                <Heart className="h-3.5 w-3.5" />
                {wishlistIds.length > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  closeWishlistDrawer();
                  openDrawer();
                }}
                aria-label="Open cart"
                className="apple-press relative inline-flex h-8 items-center gap-1 sm:gap-1.5 rounded-full px-1.5 sm:px-2.5 text-xs font-medium text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                {items.length > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--bg-pill-active)] px-1 font-mono text-[9px] font-bold text-[var(--text-inverse)]">
                    {items.length}
                  </span>
                )}
              </button>

              {/* Unified Account Button & Dropdown */}
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                  aria-label="Account menu"
                  aria-expanded={isAccountMenuOpen}
                  className="apple-press relative inline-flex h-8 items-center gap-1.5 rounded-full border border-accent-warm/45 bg-accent-warm/15 pl-1 pr-2 font-mono text-xs font-bold text-accent-warm hover:border-accent-warm cursor-pointer"
                >
                  <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent-warm/20 text-[11px]">
                    {userInitial}
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full border border-[#161615] bg-[var(--accent-verified)]"
                    />
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 transition-transform duration-150",
                      isAccountMenuOpen && "rotate-180"
                    )}
                  />
                </button>

                {isAccountMenuOpen && (
                  <div className="animate-fade-up glass-panel absolute right-0 mt-2.5 w-64 rounded-2xl bg-[var(--bg-glass-strong)] p-1.5 z-40 shadow-2xl space-y-1">
                    {/* User Info Header */}
                    <div className="px-3 py-2.5 border-b border-[var(--border-subtle)] space-y-0.5">
                      <p className="text-xs font-semibold text-text-primary truncate">
                        {user.fullName || "Vault Member"}
                      </p>
                      <p className="text-[11px] font-mono text-text-muted truncate">
                        {user.email ?? user.phone}
                      </p>
                      <p className="text-[10px] font-mono text-[var(--accent-verified)]">
                        ● {providerSummary}
                      </p>
                    </div>

                    <Link
                      href="/library"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-text-primary hover:bg-surface-elevated"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FolderLock className="h-3.5 w-3.5 text-accent-warm" />
                        <span>My Downloads &amp; Licenses</span>
                      </span>
                      {purchases.length > 0 && (
                        <span className="rounded-full bg-[var(--bg-pill)] px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                          {purchases.length}
                        </span>
                      )}
                    </Link>

                    <Link
                      href="/wishlist"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-text-primary hover:bg-surface-elevated"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Heart className="h-3.5 w-3.5 text-rose-400" />
                        <span>Saved Wishlist</span>
                      </span>
                      {wishlistIds.length > 0 && (
                        <span className="rounded-full bg-[var(--bg-pill)] px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                          {wishlistIds.length}
                        </span>
                      )}
                    </Link>

                    <Link
                      href="/account"
                      onClick={() => setIsAccountMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-text-primary hover:bg-surface-elevated"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-text-secondary" />
                      <span>Account &amp; Security</span>
                    </Link>

                    <div className="border-t border-[var(--border-subtle)] pt-1">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-rose-300 hover:bg-surface-elevated cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              href={loginHref}
              className="apple-press inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--bg-pill-active)] px-3.5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 whitespace-nowrap"
            >
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>

      {/* Optional Slim Reading Progress Hairline for Product/Bundle Pages */}
      {showScrollProgress && (
        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full bg-accent-warm transition-all duration-150 ease-out"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      )}

      {/* Clean Frosted Mobile/Tablet Navigation Drawer (< lg) */}
      {isMobileMenuOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-start lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
          >
            <div
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-md transition-opacity"
            />

            <aside className="animate-fade-up relative z-10 flex h-full w-full max-w-xs flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-2xl backdrop-saturate-180 shadow-2xl">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                <Link
                  href="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-text-primary"
                >
                  <BrandLogo className="h-5 w-5" />
                  <span className="text-sm font-semibold lowercase">
                    {BRAND_CONFIG.wordmark}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="apple-press rounded-full p-1.5 text-text-muted hover:bg-surface hover:text-text-primary cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
                {user ? (
                  /* Logged-In Unified Account Section */
                  <div className="space-y-2.5">
                    <div className="editorial-card flex items-center gap-3 rounded-2xl p-3.5">
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent-warm/40 bg-accent-warm/15 text-accent-warm font-mono text-xs font-bold">
                        {userInitial}
                        <span
                          aria-hidden="true"
                          className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#161615] bg-[var(--accent-verified)]"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">
                          {user.fullName || "Vault Member"}
                        </p>
                        <p className="text-[11px] font-mono text-text-muted truncate">
                          {user.email ?? user.phone}
                        </p>
                        <p className="text-[10px] font-mono text-[var(--accent-verified)]">
                          ● {providerSummary}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Link
                        href="/library"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-surface px-3.5 py-2.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <FolderLock className="h-3.5 w-3.5 text-accent-warm" />
                          <span>My Downloads &amp; Licenses</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          {purchases.length > 0 && (
                            <span className="rounded-full bg-[var(--bg-pill)] px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                              {purchases.length}
                            </span>
                          )}
                          <ArrowRight className="h-3.5 w-3.5 text-text-muted" />
                        </span>
                      </Link>

                      <Link
                        href="/wishlist"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-surface px-3.5 py-2.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Heart className="h-3.5 w-3.5 text-rose-400" />
                          <span>Saved Wishlist</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          {wishlistIds.length > 0 && (
                            <span className="rounded-full bg-[var(--bg-pill)] px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                              {wishlistIds.length}
                            </span>
                          )}
                          <ArrowRight className="h-3.5 w-3.5 text-text-muted" />
                        </span>
                      </Link>

                      <Link
                        href="/account"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-surface px-3.5 py-2.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <ShieldCheck className="h-3.5 w-3.5 text-text-secondary" />
                          <span>Account &amp; Security</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-text-muted" />
                      </Link>

                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-surface px-3.5 py-2.5 text-xs font-medium text-rose-300 hover:border-rose-400/40 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out</span>
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Logged-Out Visitor Entry Card */
                  <Link
                    href={loginHref}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="editorial-card flex items-center justify-between gap-3 rounded-2xl p-3.5 hover:border-[var(--border-hover)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface-elevated text-accent-warm">
                        <User className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">
                          Sign In / Create Account
                        </p>
                        <p className="text-[11px] text-text-muted truncate">
                          Unlock Cart, Wishlist &amp; Downloads
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                  </Link>
                )}

                {/* Marketplace Categories */}
                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted px-1">
                    Browse Marketplace
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCategoryClick("all")}
                      className={cn(
                        "apple-press rounded-xl border px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors",
                        activeFilter === "all"
                          ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)] border-[var(--bg-pill-active)]"
                          : "border-[var(--border-subtle)] bg-surface text-text-secondary hover:text-text-primary"
                      )}
                    >
                      All Products
                    </button>
                    {NAV_CATEGORY_LINKS.map((link) => {
                      const isActive = activeFilter === link.id;
                      return (
                        <button
                          key={link.id}
                          type="button"
                          onClick={() => handleCategoryClick(link.id)}
                          className={cn(
                            "apple-press rounded-xl border px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors",
                            isActive
                              ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)] border-[var(--bg-pill-active)]"
                              : "border-[var(--border-subtle)] bg-surface text-text-secondary hover:text-text-primary"
                          )}
                        >
                          {link.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Drawer Footer: Currency Switcher (Opens Upward) */}
              <div className="border-t border-[var(--border-subtle)] bg-surface/70 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
                <span className="text-xs text-text-secondary">Currency</span>
                <CurrencySelector variant="pill" direction="up" />
              </div>
            </aside>
          </div>,
          document.body
        )}
    </header>
  );
}
