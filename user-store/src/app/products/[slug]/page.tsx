/**
 * ============================================================================
 * FILE: src/app/products/[slug]/page.tsx
 * PURPOSE: Dynamic server route (`/products/[slug]`) that pre-generates static
 *          slug params, resolves the product or triggers 404, and renders ProductDetailClient.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing static param generation, 404 handling, or route-level metadata for products
 *
 * DO NOT MODIFY HERE FOR:
 * - Product gallery, license tier picker, or add-to-cart UI — edit src/components/product-detail/ProductDetailClient.tsx
 * - Product catalog records — edit src/data/ or src/services/catalogService.ts
 * ============================================================================
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/product-detail/ProductDetailClient";
import { ProductDetailSkeleton } from "@/components/ui/PageSkeletons";
import {
  getAllProducts,
  pickRelatedProducts,
} from "@/services/catalogService";
import {
  fetchProductBySlugFromDb,
  fetchProductsFromDb,
} from "@/services/serverCatalogService";

export function generateStaticParams() {
  return getAllProducts().map((product) => ({
    slug: product.slug,
  }));
}

// [CONFIG]: Per-product dynamic SEO title, description, and OpenGraph social card
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlugFromDb(slug);
  if (!product) {
    return { title: "Asset Not Found" };
  }

  return {
    title: product.title,
    description: product.tagline,
    openGraph: {
      title: product.title,
      description: product.tagline,
      images: [
        {
          url: product.previewMedia.thumbnailUrl,
          alt: product.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: product.title,
      description: product.tagline,
      images: [product.previewMedia.thumbnailUrl],
    },
  };
}

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([
    fetchProductBySlugFromDb(slug),
    fetchProductsFromDb(),
  ]);

  if (!product) {
    notFound();
  }

  const recommendedProducts = pickRelatedProducts(allProducts, product, 3);

  return (
    <ProductDetailClient
      product={product}
      recommendedProducts={recommendedProducts}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
