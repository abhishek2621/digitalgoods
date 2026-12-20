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

const VALID_PRODUCT_CATEGORIES = new Set([
  "digital-avatars",
  "graphics-kits",
  "ui-templates",
  "ai-systems",
]);

function mapEditorialGuide(
  rawGuide: Record<string, unknown>,
  title: string,
  tagline: string,
  compatibility: string,
  fileFormats: string[]
) {
  const readTimeLabel =
    typeof rawGuide.readTimeLabel === "string" && rawGuide.readTimeLabel.trim()
      ? rawGuide.readTimeLabel
      : typeof rawGuide.readTimeMinutes === "number"
      ? `${rawGuide.readTimeMinutes} min read · Setup Guide`
      : "3 min read · Setup Guide";

  const whyItMattersHeading =
    typeof rawGuide.whyItMattersHeading === "string" &&
    rawGuide.whyItMattersHeading.trim()
      ? rawGuide.whyItMattersHeading
      : `Why ${title} Works in Real Workflows`;

  const rawBody = Array.isArray(rawGuide.whyItMattersBody)
    ? rawGuide.whyItMattersBody
        .map((item) => String(item ?? "").trim())
        .filter(Boolean)
    : [];
  const legacyOverview =
    typeof rawGuide.overview === "string" ? rawGuide.overview.trim() : "";
  const whyItMattersBody =
    rawBody.length > 0
      ? rawBody
      : legacyOverview
      ? [legacyOverview]
      : tagline
      ? [tagline]
      : [
          `${title} delivers organized, production-ready source files compatible with ${compatibility}.`,
        ];

  const useCases = Array.isArray(rawGuide.useCases)
    ? rawGuide.useCases.map((u) => String(u ?? "").trim()).filter(Boolean)
    : [];

  const setupHeading =
    typeof rawGuide.setupHeading === "string" && rawGuide.setupHeading.trim()
      ? rawGuide.setupHeading
      : "How to Setup & Use This Pack";

  const setupIntro =
    typeof rawGuide.setupIntro === "string" && rawGuide.setupIntro.trim()
      ? rawGuide.setupIntro
      : `After unlocking ${title} in your Library, follow these quick steps to put it live:`;

  const rawSteps = Array.isArray(rawGuide.setupSteps)
    ? rawGuide.setupSteps
    : [];
  const setupSteps = rawSteps
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
    .map((step, idx) => ({
      stepNumber:
        typeof step.stepNumber === "string" && step.stepNumber.trim()
          ? step.stepNumber
          : String(idx + 1).padStart(2, "0"),
      title:
        typeof step.title === "string" && step.title.trim()
          ? step.title
          : `Step ${idx + 1}`,
      description:
        typeof step.description === "string" ? step.description : "",
      ...(typeof step.snippetOrFile === "string" && step.snippetOrFile.trim()
        ? { snippetOrFile: step.snippetOrFile }
        : {}),
      ...(typeof step.proTip === "string" && step.proTip.trim()
        ? { proTip: step.proTip }
        : {}),
    }));

  const normalizedSteps =
    setupSteps.length > 0
      ? setupSteps
      : [
          {
            stepNumber: "01",
            title: "Download & Extract Your Archive",
            description:
              "Open My Library, generate your signed download link, and extract the organized project archive.",
            snippetOrFile: `Formats: ${fileFormats.join(" · ")}`,
          },
          {
            stepNumber: "02",
            title: `Open in ${compatibility}`,
            description:
              "Import the included source files into your workspace and customize tokens, layers, or assets for your project.",
          },
        ];

  return {
    readTimeLabel,
    whyItMattersHeading,
    whyItMattersBody,
    useCases,
    setupHeading,
    setupIntro,
    setupSteps: normalizedSteps,
  };
}

export function mapDbRowToProduct(row: DbCatalogRow) {
  const rawCreator = (row.creator ?? {}) as Record<string, unknown>;
  const rawStats = (row.stats ?? {}) as Record<string, unknown>;
  const rawSpecs = (row.specs ?? {}) as Record<string, unknown>;
  const rawMedia = (row.preview_media ?? {}) as Record<string, unknown>;
  const rawGuide = (row.editorial_guide ?? {}) as Record<string, unknown>;

  const thumbnailUrl =
    typeof rawMedia.thumbnailUrl === "string" && rawMedia.thumbnailUrl.trim()
      ? rawMedia.thumbnailUrl
      : "/images/hero/featured-drop.svg";
  const galleryUrls =
    Array.isArray(rawMedia.galleryUrls) && rawMedia.galleryUrls.length > 0
      ? rawMedia.galleryUrls.map(String).filter(Boolean)
      : [thumbnailUrl];

  const fileFormats =
    Array.isArray(rawSpecs.fileFormats) && rawSpecs.fileFormats.length > 0
      ? rawSpecs.fileFormats.map(String).filter(Boolean)
      : ["ZIP Archive"];
  const compatibility =
    typeof rawSpecs.compatibility === "string" && rawSpecs.compatibility.trim()
      ? rawSpecs.compatibility
      : "Universal Digital Release";
  const category =
    row.category && VALID_PRODUCT_CATEGORIES.has(row.category)
      ? row.category
      : "digital-avatars";

  const fileTree = Array.isArray(row.file_tree)
    ? row.file_tree
        .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === "object"))
        .map((node) => ({
          folder:
            typeof node.folder === "string" && node.folder.trim()
              ? node.folder
              : "01_Assets/",
          files: Array.isArray(node.files) ? node.files.map(String) : [],
        }))
    : [];

  const sections = Array.isArray(row.sections)
    ? row.sections
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
        .map((sec, idx) => ({
          id:
            typeof sec.id === "string" && sec.id.trim()
              ? sec.id
              : `section-${idx + 1}`,
          stepNumber:
            typeof sec.stepNumber === "string" && sec.stepNumber.trim()
              ? sec.stepNumber
              : String(idx + 1).padStart(2, "0"),
          title:
            typeof sec.title === "string" && sec.title.trim()
              ? sec.title
              : `Section ${idx + 1}`,
          summary: typeof sec.summary === "string" ? sec.summary : "",
          checklist: Array.isArray(sec.checklist)
            ? sec.checklist.map(String)
            : [],
          ...(Array.isArray(sec.highlightedFiles)
            ? { highlightedFiles: sec.highlightedFiles.map(String) }
            : {}),
        }))
    : [];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline || "",
    category,
    badge: row.badge || "",
    isFeatured: Boolean(row.is_featured),
    isBestseller: Boolean(row.is_bestseller),
    isFree: Boolean(row.is_free),
    creator: {
      name:
        typeof rawCreator.name === "string" && rawCreator.name.trim()
          ? rawCreator.name
          : "DigitalGoods Studio",
      avatarUrl:
        typeof rawCreator.avatarUrl === "string" && rawCreator.avatarUrl.trim()
          ? rawCreator.avatarUrl
          : "/images/creators/creator-aria.svg",
      verified:
        typeof rawCreator.verified === "boolean" ? rawCreator.verified : true,
    },
    pricing: {
      usd: Number(row.price_usd) || 0,
      inr: Number(row.price_inr) || 0,
      commercialMultiplier: Number(row.commercial_multiplier) || 1.8,
      ...(row.compare_at_usd != null
        ? { compareAtUsd: Number(row.compare_at_usd) }
        : {}),
      ...(row.compare_at_inr != null
        ? { compareAtInr: Number(row.compare_at_inr) }
        : {}),
    },
    specs: {
      fileFormats,
      compatibility,
      licenseSummary:
        typeof rawSpecs.licenseSummary === "string" &&
        rawSpecs.licenseSummary.trim()
          ? rawSpecs.licenseSummary
          : "Personal + Commercial Tiers",
      fileCountAndSize:
        typeof rawSpecs.fileCountAndSize === "string" &&
        rawSpecs.fileCountAndSize.trim()
          ? rawSpecs.fileCountAndSize
          : row.file_count_and_size || "Verified Release Archive",
      updatedAt:
        typeof rawSpecs.updatedAt === "string" && rawSpecs.updatedAt.trim()
          ? rawSpecs.updatedAt
          : "2026",
      deliveryMethod:
        typeof rawSpecs.deliveryMethod === "string" &&
        rawSpecs.deliveryMethod.trim()
          ? rawSpecs.deliveryMethod
          : "Instant Signed Zip + License Key",
    },
    stats: {
      buyersCount:
        typeof rawStats.buyersCount === "number" ? rawStats.buyersCount : 0,
      rating: typeof rawStats.rating === "number" ? rawStats.rating : 4.9,
      reviewsCount:
        typeof rawStats.reviewsCount === "number" ? rawStats.reviewsCount : 0,
    },
    summary30Sec: Array.isArray(row.summary_30_sec)
      ? row.summary_30_sec.map(String).filter(Boolean)
      : [],
    whatsIncluded: Array.isArray(row.whats_included)
      ? row.whats_included.map(String).filter(Boolean)
      : [],
    fileTree,
    editorialGuide: mapEditorialGuide(
      rawGuide,
      row.title,
      row.tagline || "",
      compatibility,
      fileFormats
    ),
    previewMedia: {
      thumbnailUrl,
      galleryUrls: galleryUrls.length > 0 ? galleryUrls : [thumbnailUrl],
    },
    sections,
  };
}

export function mapDbRowToBundle(row: DbCatalogRow) {
  const meta = row.bundle_meta ?? {};
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle:
      typeof meta.subtitle === "string" && meta.subtitle.trim()
        ? meta.subtitle
        : row.tagline || "",
    coverImageUrl:
      typeof meta.coverImageUrl === "string" && meta.coverImageUrl.trim()
        ? meta.coverImageUrl
        : "/images/bundles/avatar-studio.svg",
    totalAssetsLabel:
      typeof meta.totalAssetsLabel === "string" && meta.totalAssetsLabel.trim()
        ? meta.totalAssetsLabel
        : row.file_count_and_size || "Curated Multi-Pack Bundle",
    savingsBadge:
      typeof meta.savingsBadge === "string" && meta.savingsBadge.trim()
        ? meta.savingsBadge
        : row.badge || "BUNDLE",
    pricing: {
      usd: Number(row.price_usd) || 0,
      inr: Number(row.price_inr) || 0,
      commercialMultiplier: Number(row.commercial_multiplier) || 1.8,
      ...(row.compare_at_usd != null
        ? { compareAtUsd: Number(row.compare_at_usd) }
        : {}),
      ...(row.compare_at_inr != null
        ? { compareAtInr: Number(row.compare_at_inr) }
        : {}),
    },
    includedItems: Array.isArray(meta.includedItems)
      ? meta.includedItems
          .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === "object"))
          .map((item, idx) => ({
            orderNumber:
              typeof item.orderNumber === "string" && item.orderNumber.trim()
                ? item.orderNumber
                : String(idx + 1).padStart(2, "0"),
            productId: String(item.productId ?? `item-${idx + 1}`),
            productSlug: String(item.productSlug ?? ""),
            title: String(item.title ?? "Included Digital Pack"),
            metaLabel: String(item.metaLabel ?? ""),
          }))
      : [],
  };
}
