/**
 * ============================================================================
 * FILE: src/app/wishlist/page.tsx
 * PURPOSE: Dedicated wishlist route (`/wishlist`) displaying all saved digital
 *          products and bundles from LibraryContext.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating the standalone wishlist page heading, empty state, or grid layout
 *
 * DO NOT MODIFY HERE FOR:
 * - Wishlist persistence or toggle actions — edit src/context/LibraryContext.tsx
 * - Slide-over wishlist drawer UI — edit src/components/storefront/WishlistDrawer.tsx
 * ============================================================================
 */
"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { AuthRequiredState } from "@/components/auth/AuthRequiredState";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { BundleShowcaseCard } from "@/components/storefront/BundleShowcaseCard";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ProductCard } from "@/components/storefront/ProductCard";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { getAllBundles, getAllProducts } from "@/services/catalogService";

export default function WishlistPage() {
  const { user, isLoading } = useAuth();
  const { wishlistIds } = useLibrary();
  const savedProducts = getAllProducts().filter((p) =>
    wishlistIds.includes(p.id)
  );
  const savedBundles = getAllBundles().filter((b) =>
    wishlistIds.includes(b.id)
  );

  const isEmpty = savedProducts.length === 0 && savedBundles.length === 0;

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      {!user ? (
        <AuthRequiredState
          isLoading={isLoading}
          title="Sign in to view your wishlist"
          description="Save your favorite 3D avatars, UI kits, and bundles across visits by signing in to your account."
        />
      ) : (
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
              SAVED ITEMS
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-text-primary">
              Your Wishlist
            </h1>
            <p className="text-sm text-text-secondary">
              Digital assets and bundles you saved for upcoming projects.
            </p>
          </div>

          {isEmpty ? (
            <div className="editorial-card rounded-2xl p-10 text-center space-y-4">
              <Heart className="mx-auto h-6 w-6 text-text-muted" />
              <p className="text-base font-medium text-text-primary">
                No saved items yet.
              </p>
              <Link
                href="/"
                className="apple-press inline-flex items-center rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)]"
              >
                Explore Assets
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              {savedBundles.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-text-primary">
                    Saved Bundles ({savedBundles.length})
                  </h2>
                  {savedBundles.map((bundle) => (
                    <BundleShowcaseCard key={bundle.id} bundle={bundle} />
                  ))}
                </div>
              )}

              {savedProducts.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-text-primary">
                    Saved Products ({savedProducts.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {savedProducts.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      <EditorialFooter />
      <CartDrawer />
    </div>
  );
}
