/**
 * ============================================================================
 * FILE: src/app/bundles/[slug]/page.tsx
 * PURPOSE: Dynamic server route (`/bundles/[slug]`) that pre-generates static
 *          slug params, resolves the bundle or triggers 404, and renders BundleDetailClient.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing static param generation, 404 handling, or route-level metadata for bundles
 *
 * DO NOT MODIFY HERE FOR:
 * - Bundle breakdown, savings UI, or purchase actions — edit src/components/product-detail/BundleDetailClient.tsx
 * - Bundle catalog records — edit src/data/ or src/services/catalogService.ts
 * ============================================================================
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BundleDetailClient } from "@/components/product-detail/BundleDetailClient";
import { BundleDetailSkeleton } from "@/components/ui/PageSkeletons";
import { getAllBundles } from "@/services/catalogService";
import { fetchBundleBySlugFromDb } from "@/services/serverCatalogService";

export function generateStaticParams() {
  return getAllBundles().map((bundle) => ({
    slug: bundle.slug,
  }));
}

// [CONFIG]: Per-bundle dynamic SEO title, description, and OpenGraph social card
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = await fetchBundleBySlugFromDb(slug);
  if (!bundle) {
    return { title: "Bundle Not Found" };
  }

  return {
    title: `${bundle.title} (${bundle.savingsBadge})`,
    description: bundle.subtitle,
    openGraph: {
      title: bundle.title,
      description: bundle.subtitle,
      images: [
        {
          url: bundle.coverImageUrl,
          alt: bundle.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: bundle.title,
      description: bundle.subtitle,
      images: [bundle.coverImageUrl],
    },
  };
}

async function BundleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = await fetchBundleBySlugFromDb(slug);

  if (!bundle) {
    notFound();
  }

  return <BundleDetailClient bundle={bundle} />;
}

export default function BundleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<BundleDetailSkeleton />}>
      <BundleContent params={params} />
    </Suspense>
  );
}
