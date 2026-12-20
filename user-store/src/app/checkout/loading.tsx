/**
 * ============================================================================
 * FILE: src/app/checkout/loading.tsx
 * PURPOSE: Route-level loading UI shown while `/checkout` loads or transitions.
 *
 * MODIFY THIS FILE WHEN:
 * - Swapping the checkout loading skeleton component
 *
 * DO NOT MODIFY HERE FOR:
 * - Skeleton layout — edit CheckoutPageSkeleton in src/components/ui/PageSkeletons.tsx
 * ============================================================================
 */
import { CheckoutPageSkeleton } from "@/components/ui/PageSkeletons";

export default function CheckoutLoading() {
  return <CheckoutPageSkeleton />;
}
