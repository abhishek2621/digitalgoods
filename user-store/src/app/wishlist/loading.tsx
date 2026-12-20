/**
 * ============================================================================
 * FILE: src/app/wishlist/loading.tsx
 * PURPOSE: Route-level loading UI shown while `/wishlist` loads or transitions.
 *
 * MODIFY THIS FILE WHEN:
 * - Swapping the wishlist loading skeleton component
 *
 * DO NOT MODIFY HERE FOR:
 * - Skeleton layout — edit CatalogPageSkeleton in src/components/ui/PageSkeletons.tsx
 * ============================================================================
 */
import { CatalogPageSkeleton } from "@/components/ui/PageSkeletons";

export default function WishlistLoading() {
  return <CatalogPageSkeleton />;
}
