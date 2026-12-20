/**
 * ============================================================================
 * FILE: src/app/library/loading.tsx
 * PURPOSE: Route-level loading UI shown while `/library` loads or transitions.
 *
 * MODIFY THIS FILE WHEN:
 * - Swapping the buyer library loading skeleton component
 *
 * DO NOT MODIFY HERE FOR:
 * - Skeleton layout — edit LibraryPageSkeleton in src/components/ui/PageSkeletons.tsx
 * ============================================================================
 */
import { LibraryPageSkeleton } from "@/components/ui/PageSkeletons";

export default function LibraryLoading() {
  return <LibraryPageSkeleton />;
}
