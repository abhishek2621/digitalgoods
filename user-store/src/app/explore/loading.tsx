/**
 * ============================================================================
 * FILE: src/app/explore/loading.tsx
 * PURPOSE: Route-level loading UI shown while `/explore` loads or transitions.
 *
 * MODIFY THIS FILE WHEN:
 * - Swapping the explore catalog loading skeleton component
 *
 * DO NOT MODIFY HERE FOR:
 * - Skeleton grid design — edit CatalogPageSkeleton in src/components/ui/PageSkeletons.tsx
 * ============================================================================
 */
import { CatalogPageSkeleton } from "@/components/ui/PageSkeletons";

export default function ExploreLoading() {
  return <CatalogPageSkeleton />;
}
