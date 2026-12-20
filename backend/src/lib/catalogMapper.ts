/**
 * ============================================================================
 * FILE: backend/src/lib/catalogMapper.ts
 * PURPOSE: Maps PostgreSQL `public.catalog_items` rows cleanly to storefront
 *          Product and Bundle response payloads without exposing internal fields.
 * ============================================================================
 */

export interface DbCatalogRow {
  id: string;
  item_type: "product" | "bundle";
  slug: string;
  title: string;
  category: string | null;
  badge: string;
  tagline: string;
  is_featured: boolean;
  is_bestseller: boolean;
  is_free: boolean;
  price_usd: number | string;
  price_inr: number | string;
  commercial_multiplier: number | string;
  studio_multiplier?: number | string;
  compare_at_usd: number | string | null;
  compare_at_inr: number | string | null;
  file_count_and_size: string;
  creator: Record<string, unknown> | null;
  specs: Record<string, unknown> | null;
  stats: Record<string, unknown> | null;
  preview_media: Record<string, unknown> | null;
  summary_30_sec: unknown[] | null;
  whats_included: unknown[] | null;
  file_tree: unknown[] | null;
  editorial_guide: Record<string, unknown> | null;
  sections: unknown[] | null;
  bundle_meta: Record<string, unknown> | null;
}

export function mapDbRowToProduct(row: DbCatalogRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    category: row.category ?? "digital-avatars",
    badge: row.badge,
    isFeatured: Boolean(row.is_featured),
    isBestseller: Boolean(row.is_bestseller),
    isFree: Boolean(row.is_free),
    creator: row.creator ?? {
      name: "DigitalGoods Studio",
      avatarUrl: "/images/creators/aria.svg",
      verified: true,
    },
    pricing: {
      usd: Number(row.price_usd),
      inr: Number(row.price_inr),
      commercialMultiplier: Number(row.commercial_multiplier),
      ...(row.compare_at_usd != null
        ? { compareAtUsd: Number(row.compare_at_usd) }
        : {}),
      ...(row.compare_at_inr != null
        ? { compareAtInr: Number(row.compare_at_inr) }
        : {}),
    },
    specs: row.specs ?? {},
    stats: row.stats ?? { buyersCount: 0, rating: 4.9, reviewsCount: 0 },
    summary30Sec: Array.isArray(row.summary_30_sec) ? row.summary_30_sec : [],
    whatsIncluded: Array.isArray(row.whats_included) ? row.whats_included : [],
    fileTree: Array.isArray(row.file_tree) ? row.file_tree : [],
    editorialGuide: row.editorial_guide ?? {},
    previewMedia: row.preview_media ?? { thumbnailUrl: "", galleryUrls: [] },
    sections: Array.isArray(row.sections) ? row.sections : [],
  };
}

export function mapDbRowToBundle(row: DbCatalogRow) {
  const meta = row.bundle_meta ?? {};
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle:
      typeof meta.subtitle === "string" ? meta.subtitle : row.tagline || "",
    coverImageUrl:
      typeof meta.coverImageUrl === "string" ? meta.coverImageUrl : "",
    totalAssetsLabel:
      typeof meta.totalAssetsLabel === "string"
        ? meta.totalAssetsLabel
        : row.file_count_and_size,
    savingsBadge:
      typeof meta.savingsBadge === "string" ? meta.savingsBadge : row.badge,
    pricing: {
      usd: Number(row.price_usd),
      inr: Number(row.price_inr),
      commercialMultiplier: Number(row.commercial_multiplier),
      ...(row.compare_at_usd != null
        ? { compareAtUsd: Number(row.compare_at_usd) }
        : {}),
      ...(row.compare_at_inr != null
        ? { compareAtInr: Number(row.compare_at_inr) }
        : {}),
    },
    includedItems: Array.isArray(meta.includedItems) ? meta.includedItems : [],
  };
}
