/**
 * ============================================================================
 * FILE: src/context/StoreProviders.tsx
 * PURPOSE: Composes all client-side React context providers and global drawers
 *          (Currency, Toast, Library, Cart, Spotlight, WishlistDrawer) at the app root.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding or reordering a global context provider or persistent root overlay
 *
 * DO NOT MODIFY HERE FOR:
 * - Individual provider state logic — edit the corresponding file in src/context/
 * - Global HTML metadata, fonts, or body styles — edit src/app/layout.tsx
 * ============================================================================
 */
"use client";

import { WishlistDrawer } from "@/components/storefront/WishlistDrawer";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { CurrencyProvider } from "@/context/CurrencyContext";
import { LibraryProvider } from "@/context/LibraryContext";
import { SpotlightProvider } from "@/context/SpotlightContext";
import { ToastProvider } from "@/context/ToastContext";

export function StoreProviders({ children }: { children: React.ReactNode }) {
  return (
    <CurrencyProvider>
      <ToastProvider>
        <AuthProvider>
          <LibraryProvider>
            <CartProvider>
              <SpotlightProvider>
                {children}
                <WishlistDrawer />
              </SpotlightProvider>
            </CartProvider>
          </LibraryProvider>
        </AuthProvider>
      </ToastProvider>
    </CurrencyProvider>
  );
}
