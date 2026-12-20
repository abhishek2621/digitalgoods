/**
 * ============================================================================
 * FILE: src/components/ui/PageSkeletons.tsx
 * PURPOSE: Reusable warm-dark frosted skeleton loaders shared by Next.js route
 *          `loading.tsx` files and `<Suspense fallback>` boundaries.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting skeleton card counts, grid proportions, or shimmer styling
 * - Adding a new route that needs a matching layout-preserving loading screen
 *
 * DO NOT MODIFY HERE FOR:
 * - Shimmer keyframes or colors — edit `.skeleton-shimmer` in src/app/globals.css
 * - Inline button spinners — use `Loader2` directly in the triggering action component
 * ============================================================================
 */
import { cn } from "@/lib/cn";

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-xl", className)}
    />
  );
}

/**
 * Shared top navbar silhouette so skeleton screens match the real layout height.
 */
function NavbarSkeleton() {
  return (
    <div className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass-strong)] backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <SkeletonBlock className="h-6 w-6 rounded-full" />
          <SkeletonBlock className="h-4 w-24 rounded-full" />
        </div>
        <div className="hidden lg:flex items-center gap-5">
          <SkeletonBlock className="h-3 w-14 rounded-full" />
          <SkeletonBlock className="h-3 w-14 rounded-full" />
          <SkeletonBlock className="h-3 w-16 rounded-full" />
          <SkeletonBlock className="h-3 w-12 rounded-full" />
          <SkeletonBlock className="h-3 w-16 rounded-full" />
        </div>
        <SkeletonBlock className="h-9 w-36 sm:w-64 rounded-full" />
      </div>
    </div>
  );
}

/**
 * Reusable 3-column product card skeleton matching ProductCard proportions.
 */
function ProductCardSkeleton() {
  return (
    <div className="editorial-card rounded-2xl p-3 space-y-3">
      <SkeletonBlock className="aspect-[16/10] w-full rounded-xl" />
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <SkeletonBlock className="h-7 w-7 shrink-0 rounded-full" />
          <div className="space-y-1.5 flex-1">
            <SkeletonBlock className="h-3.5 w-3/4 rounded-full" />
            <SkeletonBlock className="h-2.5 w-1/2 rounded-full" />
          </div>
        </div>
        <SkeletonBlock className="h-7 w-16 shrink-0 rounded-full" />
      </div>
    </div>
  );
}

// [CONFIG]: Default number of skeleton cards displayed for catalog/wishlist grids
const GRID_SKELETON_COUNT = 6;

export function StorefrontSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-10 space-y-14 pb-24">
        {/* Hero Split Skeleton */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <SkeletonBlock className="h-6 w-44 rounded-full" />
            <div className="space-y-3">
              <SkeletonBlock className="h-10 sm:h-12 w-5/6" />
              <SkeletonBlock className="h-10 sm:h-12 w-2/3" />
            </div>
            <SkeletonBlock className="h-4 w-full max-w-lg rounded-full" />
            <SkeletonBlock className="h-4 w-4/5 max-w-md rounded-full" />
            <div className="flex gap-3 pt-2">
              <SkeletonBlock className="h-11 w-44 rounded-full" />
              <SkeletonBlock className="h-11 w-36 rounded-full" />
            </div>
          </div>
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <SkeletonBlock className="h-36 rounded-2xl" />
            <SkeletonBlock className="h-36 rounded-2xl" />
            <SkeletonBlock className="h-36 rounded-2xl" />
            <SkeletonBlock className="h-36 rounded-2xl" />
          </div>
        </section>

        {/* Product Grid Skeleton */}
        <section className="space-y-6">
          <div className="flex items-end justify-between border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-2">
              <SkeletonBlock className="h-3 w-24 rounded-full" />
              <SkeletonBlock className="h-7 w-52" />
            </div>
            <SkeletonBlock className="h-4 w-20 rounded-full" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export function CatalogPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <NavbarSkeleton />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12 pb-24 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-3 w-28 rounded-full" />
            <SkeletonBlock className="h-10 w-56 sm:w-72" />
            <SkeletonBlock className="h-3.5 w-44 rounded-full" />
          </div>
          <div className="flex items-center gap-2.5">
            <SkeletonBlock className="h-9 w-28 rounded-full" />
            <SkeletonBlock className="h-9 w-28 rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: GRID_SKELETON_COUNT }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      </main>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <NavbarSkeleton />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Content Column */}
          <div className="lg:col-span-8 space-y-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <SkeletonBlock className="h-6 w-28 rounded-full" />
                <SkeletonBlock className="h-6 w-36 rounded-full" />
              </div>
              <SkeletonBlock className="h-11 sm:h-14 w-5/6" />
              <SkeletonBlock className="h-4 w-full max-w-2xl rounded-full" />
              <SkeletonBlock className="h-4 w-3/4 max-w-xl rounded-full" />
              <div className="flex items-center gap-3 pt-2">
                <SkeletonBlock className="h-10 w-36 rounded-full" />
                <SkeletonBlock className="h-10 w-32 rounded-full" />
                <SkeletonBlock className="h-10 w-36 rounded-full" />
              </div>
            </div>

            <SkeletonBlock className="aspect-[16/9] w-full rounded-2xl sm:rounded-3xl" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-y border-[var(--border-subtle)] py-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <SkeletonBlock className="h-7 w-7 shrink-0 rounded-lg" />
                  <div className="space-y-1.5 flex-1">
                    <SkeletonBlock className="h-2.5 w-16 rounded-full" />
                    <SkeletonBlock className="h-4 w-28 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Sticky Purchase Rail Skeleton */}
          <aside className="lg:col-span-4 editorial-card rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <SkeletonBlock className="h-3 w-24 rounded-full" />
                <SkeletonBlock className="h-9 w-28" />
              </div>
              <SkeletonBlock className="h-6 w-20 rounded-full" />
            </div>
            <div className="space-y-2.5">
              <SkeletonBlock className="h-16 w-full rounded-xl" />
              <SkeletonBlock className="h-16 w-full rounded-xl" />
            </div>
            <SkeletonBlock className="h-11 w-full rounded-full" />
            <SkeletonBlock className="h-10 w-full rounded-full" />
          </aside>
        </div>
      </main>
    </div>
  );
}

export function BundleDetailSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <NavbarSkeleton />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-6">
            <SkeletonBlock className="h-6 w-36 rounded-full" />
            <SkeletonBlock className="h-12 w-3/4" />
            <SkeletonBlock className="h-4 w-2/3 rounded-full" />
            <SkeletonBlock className="aspect-[16/9] w-full rounded-2xl" />
            <div className="space-y-3 pt-4">
              <SkeletonBlock className="h-20 w-full rounded-2xl" />
              <SkeletonBlock className="h-20 w-full rounded-2xl" />
              <SkeletonBlock className="h-20 w-full rounded-2xl" />
            </div>
          </div>

          <aside className="lg:col-span-4 editorial-card rounded-2xl p-5 space-y-5">
            <SkeletonBlock className="h-8 w-32" />
            <SkeletonBlock className="h-14 w-full rounded-xl" />
            <SkeletonBlock className="h-11 w-full rounded-full" />
            <SkeletonBlock className="h-10 w-full rounded-full" />
          </aside>
        </div>
      </main>
    </div>
  );
}

export function LibraryPageSkeleton({
  withNavbar = true,
}: {
  withNavbar?: boolean;
}) {
  return (
    <div className={withNavbar ? "min-h-screen flex flex-col bg-canvas" : "flex-1"}>
      {withNavbar && <NavbarSkeleton />}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-8 sm:pt-12 pb-24 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-3 w-28 rounded-full" />
            <SkeletonBlock className="h-10 w-64" />
            <SkeletonBlock className="h-4 w-80 max-w-full rounded-full" />
          </div>
          <SkeletonBlock className="h-10 w-56 rounded-full" />
        </div>

        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="editorial-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <SkeletonBlock className="h-16 w-24 shrink-0 rounded-xl" />
                <div className="space-y-2">
                  <SkeletonBlock className="h-4 w-48 rounded-full" />
                  <SkeletonBlock className="h-3 w-36 rounded-full" />
                </div>
              </div>
              <SkeletonBlock className="h-10 w-40 rounded-full" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <NavbarSkeleton />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-8 sm:pt-12 pb-24 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-28 rounded-full" />
            <SkeletonBlock className="h-10 w-64" />
          </div>
          <SkeletonBlock className="h-9 w-28 rounded-full" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 editorial-card rounded-2xl p-6 space-y-5">
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="h-11 w-full rounded-xl" />
            <SkeletonBlock className="h-11 w-full rounded-xl" />
            <div className="grid grid-cols-3 gap-2.5 pt-2">
              <SkeletonBlock className="h-12 rounded-xl" />
              <SkeletonBlock className="h-12 rounded-xl" />
              <SkeletonBlock className="h-12 rounded-xl" />
            </div>
          </div>
          <div className="lg:col-span-5 editorial-card rounded-2xl p-6 space-y-4">
            <SkeletonBlock className="h-5 w-36" />
            <SkeletonBlock className="h-16 w-full rounded-xl" />
            <SkeletonBlock className="h-12 w-full rounded-full" />
          </div>
        </div>
      </main>
    </div>
  );
}
