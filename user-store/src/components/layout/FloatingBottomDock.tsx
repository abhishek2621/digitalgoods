/**
 * ============================================================================
 * FILE: src/components/layout/FloatingBottomDock.tsx
 * PURPOSE: Floating glassmorphism bottom dock shown only for signed-in buyers,
 *          providing quick access to Home, Spotlight search, and Cart without
 *          rendering currency or sign-in popups for guest visitors.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, removing, or restyling quick-action buttons in the floating dock
 * - Adjusting safe-area bottom positioning or responsive dock sizing
 *
 * DO NOT MODIFY HERE FOR:
 * - Top sticky navigation bar or mobile drawer currency controls (see StoreNavbar.tsx)
 * - Spotlight modal behavior (see src/components/layout/SpotlightSearchModal.tsx)
 * - Cart drawer contents (see src/components/storefront/CartDrawer.tsx)
 * ============================================================================
 */

"use client";

import Link from "next/link";
import { Search, ShoppingBag } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLibrary } from "@/context/LibraryContext";
import { useSpotlight } from "@/context/SpotlightContext";

interface FloatingBottomDockProps {
  onFocusSearch?: () => void;
}

export function FloatingBottomDock({ onFocusSearch }: FloatingBottomDockProps) {
  const { user } = useAuth();
  const { items, openDrawer } = useCart();
  const { closeWishlistDrawer } = useLibrary();
  const { openSpotlight } = useSpotlight();

  // [CONFIG]: Keep the storefront free of floating Sign In / Currency popups for guests.
  if (!user) return null;

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 max-w-[calc(100vw-1.5rem)]">
      <div className="flex items-center gap-2">
        <Link
          href="/"
          aria-label="Scroll or return home"
          className="glass-panel apple-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-primary hover:scale-105 hover:border-[var(--border-hover)]"
        >
          <BrandLogo className="h-5 w-5" />
        </Link>

        <div className="glass-panel flex h-11 items-center gap-1 rounded-full px-2">
          <button
            type="button"
            onClick={onFocusSearch ?? openSpotlight}
            className="apple-press inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeWishlistDrawer();
              openDrawer();
            }}
            className="apple-press inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill)] border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium text-text-primary hover:border-[var(--border-hover)] cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{items.length > 0 ? `Cart (${items.length})` : "Cart"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
