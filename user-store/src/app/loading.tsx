/**
 * ============================================================================
 * FILE: src/app/loading.tsx
 * PURPOSE: Route-level loading UI shown while the storefront home route (`/`)
 *          streams or transitions.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing which skeleton layout renders for the home route
 *
 * DO NOT MODIFY HERE FOR:
 * - Skeleton visual design — edit StorefrontSkeleton in src/components/ui/PageSkeletons.tsx
 * ============================================================================
 */
import { StorefrontSkeleton } from "@/components/ui/PageSkeletons";

export default function HomeLoading() {
  return <StorefrontSkeleton />;
}
