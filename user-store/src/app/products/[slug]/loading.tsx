/**
 * ============================================================================
 * FILE: src/app/products/[slug]/loading.tsx
 * PURPOSE: Route-level loading UI shown while a product detail page loads.
 *
 * MODIFY THIS FILE WHEN:
 * - Swapping the product detail loading skeleton component
 *
 * DO NOT MODIFY HERE FOR:
 * - Skeleton layout — edit ProductDetailSkeleton in src/components/ui/PageSkeletons.tsx
 * ============================================================================
 */
import { ProductDetailSkeleton } from "@/components/ui/PageSkeletons";

export default function ProductDetailLoading() {
  return <ProductDetailSkeleton />;
}
