/**
 * ============================================================================
 * FILE: src/app/bundles/[slug]/loading.tsx
 * PURPOSE: Route-level loading UI shown while a bundle detail page loads.
 *
 * MODIFY THIS FILE WHEN:
 * - Swapping the bundle detail loading skeleton component
 *
 * DO NOT MODIFY HERE FOR:
 * - Skeleton layout — edit BundleDetailSkeleton in src/components/ui/PageSkeletons.tsx
 * ============================================================================
 */
import { BundleDetailSkeleton } from "@/components/ui/PageSkeletons";

export default function BundleDetailLoading() {
  return <BundleDetailSkeleton />;
}
