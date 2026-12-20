/**
 * ============================================================================
 * FILE: src/services/serverCatalogService.ts
 * PURPOSE: Server-only cached catalog loaders using Next.js `"use cache"` and
 *          `cacheLife("minutes")` for `/` , `/explore`, `/products/[slug]`, and
 *          `/bundles/[slug]`. Kept strictly separate from client-safe helpers
 *          in `src/services/catalogService.ts`.
 * ============================================================================
 */
"use cache";

import { cacheLife } from "next/cache";
import { MOCK_BUNDLES } from "@/data/mockBundles";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import type {
  Bundle,
  Product,
  ProductCategory,
  ProductEditorialGuide,
} from "@/types/store";

const VALID_CATEGORIES = new Set<ProductCategory>([
  "digital-avatars",
  "graphics-kits",
  "ui-templates",
  "ai-systems",
]);

const DEFAULT_PRODUCT_IMAGE = "/images/hero/featured-drop.svg";
const DEFAULT_CREATOR_AVATAR = "/images/creators/creator-aria.svg";
const DEFAULT_BUNDLE_COVER = "/images/bundles/avatar-studio.svg";

const BACKEND_ORIGIN = (
  process.env.BACKEND_URL?.trim() || "http://127.0.0.1:4000"
).replace(/\/+$/, "");

function safeAssetUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed === "/images/products/default.svg" ||
    trimmed === "/images/creators/aria.svg"
  ) {
    return fallback;
  }
  return trimmed;
}

function normalizeEditorialGuide(
  rawGuide: unknown,
  fallbackGuide: ProductEditorialGuide | undefined,
  title: string,
  tagline: string,
  compatibility: string,
  fileFormats: string[]
): ProductEditorialGuide {
  const g =
    rawGuide && typeof rawGuide === "object"
      ? (rawGuide as Record<string, unknown>)
      : {};

  const bodyFromApi = Array.isArray(g.whyItMattersBody)
    ? g.whyItMattersBody.map(String).filter((s) => s.trim().length > 0)
    : [];
  const legacyOverview =
    typeof g.overview === "string" && g.overview.trim() ? [g.overview.trim()] : [];
  const whyItMattersBody =
    bodyFromApi.length > 0
      ? bodyFromApi
      : legacyOverview.length > 0
      ? legacyOverview
      : fallbackGuide?.whyItMattersBody && fallbackGuide.whyItMattersBody.length > 0
      ? fallbackGuide.whyItMattersBody
      : tagline
      ? [tagline]
      : [`${title} ships ready-to-use source files for ${compatibility}.`];

  const useCasesFromApi = Array.isArray(g.useCases)
    ? g.useCases.map(String).filter((s) => s.trim().length > 0)
    : [];
  const useCases =
    useCasesFromApi.length > 0
      ? useCasesFromApi
      : fallbackGuide?.useCases ?? [];

  const stepsFromApi = Array.isArray(g.setupSteps)
    ? g.setupSteps.filter(
        (s): s is ProductEditorialGuide["setupSteps"][number] =>
          Boolean(s && typeof s === "object")
      )
    : [];
  const setupSteps =
    stepsFromApi.length > 0
      ? stepsFromApi
      : fallbackGuide?.setupSteps && fallbackGuide.setupSteps.length > 0
      ? fallbackGuide.setupSteps
      : [
          {
            stepNumber: "01",
            title: "Download & Extract Your Archive",
            description:
              "Open My Library, generate your signed download link, and extract the organized archive.",
            snippetOrFile: `Formats: ${fileFormats.join(" · ")}`,
          },
          {
            stepNumber: "02",
            title: `Open in ${compatibility}`,
            description:
              "Import the source files into your workspace and customize them for your project.",
          },
        ];

  return {
    readTimeLabel:
      typeof g.readTimeLabel === "string" && g.readTimeLabel.trim()
        ? g.readTimeLabel
        : fallbackGuide?.readTimeLabel ?? "3 min read · Setup Guide",
    whyItMattersHeading:
      typeof g.whyItMattersHeading === "string" && g.whyItMattersHeading.trim()
        ? g.whyItMattersHeading
        : fallbackGuide?.whyItMattersHeading ??
          `Why ${title} Works in Real Workflows`,
    whyItMattersBody,
    useCases,
    setupHeading:
      typeof g.setupHeading === "string" && g.setupHeading.trim()
        ? g.setupHeading
        : fallbackGuide?.setupHeading ?? "How to Setup & Use This Pack",
    setupIntro:
      typeof g.setupIntro === "string" && g.setupIntro.trim()
        ? g.setupIntro
        : fallbackGuide?.setupIntro ??
          `After unlocking ${title} in your Library, follow these quick steps to put it live:`,
    setupSteps,
  };
}

function normalizeProductFromBackend(raw: Partial<Product>): Product | null {
  if (!raw || typeof raw !== "object" || !raw.slug || !raw.title) {
    return null;
  }

  const fallback = MOCK_PRODUCTS.find(
    (p) => p.slug === raw.slug || (raw.id && p.id === raw.id)
  );
  const category =
    raw.category && VALID_CATEGORIES.has(raw.category)
      ? raw.category
      : fallback?.category ?? "digital-avatars";

  const thumbnailUrl = safeAssetUrl(
    raw.previewMedia?.thumbnailUrl,
    fallback?.previewMedia.thumbnailUrl ?? DEFAULT_PRODUCT_IMAGE
  );
  const galleryUrls =
    Array.isArray(raw.previewMedia?.galleryUrls) &&
    raw.previewMedia.galleryUrls.length > 0
      ? raw.previewMedia.galleryUrls
          .map((u) => safeAssetUrl(u, thumbnailUrl))
          .filter(Boolean)
      : fallback?.previewMedia.galleryUrls ?? [thumbnailUrl];

  const fileFormats =
    Array.isArray(raw.specs?.fileFormats) && raw.specs.fileFormats.length > 0
      ? raw.specs.fileFormats.map(String)
      : fallback?.specs.fileFormats ?? ["ZIP Archive"];

  const compatibility =
    raw.specs?.compatibility?.trim() ||
    fallback?.specs.compatibility ||
    "Universal Digital Release";

  return {
    id: raw.id || fallback?.id || `prod-${raw.slug}`,
    slug: raw.slug,
    title: raw.title,
    tagline: raw.tagline ?? fallback?.tagline ?? "",
    category,
    badge: raw.badge ?? fallback?.badge ?? "",
    isFeatured: Boolean(raw.isFeatured ?? fallback?.isFeatured),
    isBestseller: Boolean(raw.isBestseller ?? fallback?.isBestseller),
    isFree: Boolean(raw.isFree ?? fallback?.isFree),
    creator: {
      name: raw.creator?.name?.trim() || fallback?.creator.name || "DigitalGoods Studio",
      avatarUrl: safeAssetUrl(
        raw.creator?.avatarUrl,
        fallback?.creator.avatarUrl ?? DEFAULT_CREATOR_AVATAR
      ),
      verified:
        typeof raw.creator?.verified === "boolean"
          ? raw.creator.verified
          : fallback?.creator.verified ?? true,
    },
    pricing: {
      usd: Number(raw.pricing?.usd ?? fallback?.pricing.usd ?? 0) || 0,
      inr: Number(raw.pricing?.inr ?? fallback?.pricing.inr ?? 0) || 0,
      commercialMultiplier:
        Number(
          raw.pricing?.commercialMultiplier ??
            fallback?.pricing.commercialMultiplier ??
            1.8
        ) || 1.8,
      ...(raw.pricing?.compareAtUsd != null
        ? { compareAtUsd: Number(raw.pricing.compareAtUsd) }
        : fallback?.pricing.compareAtUsd != null
        ? { compareAtUsd: fallback.pricing.compareAtUsd }
        : {}),
      ...(raw.pricing?.compareAtInr != null
        ? { compareAtInr: Number(raw.pricing.compareAtInr) }
        : fallback?.pricing.compareAtInr != null
        ? { compareAtInr: fallback.pricing.compareAtInr }
        : {}),
    },
    specs: {
      licenseSummary:
        raw.specs?.licenseSummary?.trim() ||
        fallback?.specs.licenseSummary ||
        "Personal & Commercial",
      fileFormats,
      fileCountAndSize:
        raw.specs?.fileCountAndSize?.trim() ||
        fallback?.specs.fileCountAndSize ||
        "Verified Release Archive",
      updatedAt:
        raw.specs?.updatedAt?.trim() || fallback?.specs.updatedAt || "2026",
      compatibility,
      deliveryMethod:
        raw.specs?.deliveryMethod?.trim() ||
        fallback?.specs.deliveryMethod ||
        "Instant Secure Zip",
    },
    stats: {
      buyersCount:
        typeof raw.stats?.buyersCount === "number"
          ? raw.stats.buyersCount
          : fallback?.stats.buyersCount ?? 0,
      rating:
        typeof raw.stats?.rating === "number"
          ? raw.stats.rating
          : fallback?.stats.rating ?? 4.9,
      reviewsCount:
        typeof raw.stats?.reviewsCount === "number"
          ? raw.stats.reviewsCount
          : fallback?.stats.reviewsCount ?? 0,
    },
    summary30Sec:
      Array.isArray(raw.summary30Sec) && raw.summary30Sec.length > 0
        ? raw.summary30Sec.map(String)
        : fallback?.summary30Sec ?? [],
    whatsIncluded:
      Array.isArray(raw.whatsIncluded) && raw.whatsIncluded.length > 0
        ? raw.whatsIncluded.map(String)
        : fallback?.whatsIncluded ?? [],
    fileTree:
      Array.isArray(raw.fileTree) && raw.fileTree.length > 0
        ? raw.fileTree
        : fallback?.fileTree ?? [],
    editorialGuide: normalizeEditorialGuide(
      raw.editorialGuide,
      fallback?.editorialGuide,
      raw.title,
      raw.tagline ?? fallback?.tagline ?? "",
      compatibility,
      fileFormats
    ),
    previewMedia: {
      thumbnailUrl,
      galleryUrls,
      ...(raw.previewMedia?.demoVideoUrl
        ? { demoVideoUrl: raw.previewMedia.demoVideoUrl }
        : {}),
    },
    sections:
      Array.isArray(raw.sections) && raw.sections.length > 0
        ? raw.sections
        : fallback?.sections ?? [],
  };
}

function normalizeBundleFromBackend(raw: Partial<Bundle>): Bundle | null {
  if (!raw || typeof raw !== "object" || !raw.slug || !raw.title) {
    return null;
  }

  const fallback = MOCK_BUNDLES.find(
    (b) => b.slug === raw.slug || (raw.id && b.id === raw.id)
  );

  return {
    id: raw.id || fallback?.id || `bundle-${raw.slug}`,
    slug: raw.slug,
    title: raw.title,
    subtitle: raw.subtitle?.trim() || fallback?.subtitle || "",
    coverImageUrl: safeAssetUrl(
      raw.coverImageUrl,
      fallback?.coverImageUrl ?? DEFAULT_BUNDLE_COVER
    ),
    totalAssetsLabel:
      raw.totalAssetsLabel?.trim() ||
      fallback?.totalAssetsLabel ||
      "Curated Multi-Pack Bundle",
    savingsBadge: raw.savingsBadge?.trim() || fallback?.savingsBadge || "BUNDLE",
    pricing: {
      usd: Number(raw.pricing?.usd ?? fallback?.pricing.usd ?? 0) || 0,
      inr: Number(raw.pricing?.inr ?? fallback?.pricing.inr ?? 0) || 0,
      commercialMultiplier:
        Number(
          raw.pricing?.commercialMultiplier ??
            fallback?.pricing.commercialMultiplier ??
            1.8
        ) || 1.8,
      ...(raw.pricing?.compareAtUsd != null
        ? { compareAtUsd: Number(raw.pricing.compareAtUsd) }
        : fallback?.pricing.compareAtUsd != null
        ? { compareAtUsd: fallback.pricing.compareAtUsd }
        : {}),
      ...(raw.pricing?.compareAtInr != null
        ? { compareAtInr: Number(raw.pricing.compareAtInr) }
        : fallback?.pricing.compareAtInr != null
        ? { compareAtInr: fallback.pricing.compareAtInr }
        : {}),
    },
    includedItems:
      Array.isArray(raw.includedItems) && raw.includedItems.length > 0
        ? raw.includedItems
        : fallback?.includedItems ?? [],
  };
}

async function fetchBackendJson<T>(path: string): Promise<T | null> {
  if (!/^https?:\/\//.test(BACKEND_ORIGIN)) {
    return null;
  }
  try {
    const res = await fetch(`${BACKEND_ORIGIN}${path}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchProductsFromDb(): Promise<Product[]> {
  cacheLife("minutes");
  const data = await fetchBackendJson<{ products?: Partial<Product>[] }>(
    "/catalog/products"
  );
  if (data?.products && data.products.length > 0) {
    const normalized = data.products
      .map(normalizeProductFromBackend)
      .filter((p): p is Product => Boolean(p));
    if (normalized.length > 0) {
      return normalized;
    }
  }
  return MOCK_PRODUCTS;
}

export async function fetchProductBySlugFromDb(
  slug: string
): Promise<Product | undefined> {
  cacheLife("minutes");
  const safeSlug = encodeURIComponent(slug);
  const data = await fetchBackendJson<{ product?: Partial<Product> }>(
    `/catalog/products/${safeSlug}`
  );
  if (data?.product) {
    const normalized = normalizeProductFromBackend(data.product);
    if (normalized) return normalized;
  }
  return MOCK_PRODUCTS.find((p) => p.slug === slug);
}

export async function fetchBundlesFromDb(): Promise<Bundle[]> {
  cacheLife("minutes");
  const data = await fetchBackendJson<{ bundles?: Partial<Bundle>[] }>(
    "/catalog/bundles"
  );
  if (data?.bundles && data.bundles.length > 0) {
    const normalized = data.bundles
      .map(normalizeBundleFromBackend)
      .filter((b): b is Bundle => Boolean(b));
    if (normalized.length > 0) {
      return normalized;
    }
  }
  return MOCK_BUNDLES;
}

export async function fetchBundleBySlugFromDb(
  slug: string
): Promise<Bundle | undefined> {
  cacheLife("minutes");
  const safeSlug = encodeURIComponent(slug);
  const data = await fetchBackendJson<{ bundle?: Partial<Bundle> }>(
    `/catalog/bundles/${safeSlug}`
  );
  if (data?.bundle) {
    const normalized = normalizeBundleFromBackend(data.bundle);
    if (normalized) return normalized;
  }
  return MOCK_BUNDLES.find((b) => b.slug === slug);
}
