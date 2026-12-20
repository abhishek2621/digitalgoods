/**
 * ============================================================================
 * FILE: src/types/store.ts
 * PURPOSE: Shared TypeScript domain models for currencies, catalog filters,
 *          products, bundles, cart items, purchased licenses, and downloads.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding new product/bundle fields, license tiers, or catalog categories
 * - Extending supported CurrencyCode values or API response contracts
 *
 * DO NOT MODIFY HERE FOR:
 * - Populating mock products or bundle entries (see src/data/mockProducts.ts, src/data/mockBundles.ts)
 * - Implementing pricing calculations or filter logic (see src/lib/formatPrice.ts, src/lib/searchFilter.ts)
 * ============================================================================
 */
// [CONFIG]: Supported ISO currency codes (keep in sync with SUPPORTED_CURRENCIES in src/config/currency.ts)
export type CurrencyCode =
  | "INR"
  | "USD"
  | "EUR"
  | "GBP"
  | "AED"
  | "SGD"
  | "AUD"
  | "CAD"
  | "CNY"
  | "JPY";

// [CONFIG]: Primary storefront product category slugs
export type ProductCategory =
  | "digital-avatars"
  | "graphics-kits"
  | "ui-templates"
  | "ai-systems";

// [CONFIG]: Valid catalog tab/pill filters (keep in sync with VALID_CATALOG_FILTERS in src/lib/searchFilter.ts)
export type CatalogFilter =
  | "all"
  | "bundles"
  | ProductCategory
  | "bestsellers"
  | "freebies";

// [CONFIG]: Available licensing tiers selectable on product and bundle cards
export type LicenseTier = "personal" | "commercial";

export interface ProductPricing {
  usd: number;
  inr: number;
  // [CONFIG]: Multiplier applied to base Personal price when Commercial tier is selected
  commercialMultiplier: number;
  compareAtUsd?: number;
  compareAtInr?: number;
}

export interface ProductSpecs {
  licenseSummary: string;
  fileFormats: string[];
  fileCountAndSize: string;
  updatedAt: string;
  compatibility: string;
  deliveryMethod: string;
}

export interface ProductSection {
  id: string;
  stepNumber: string;
  title: string;
  summary: string;
  checklist: string[];
  highlightedFiles?: string[];
}

export interface ProductFileTreeNode {
  folder: string;
  files: string[];
}

export interface ProductSetupStep {
  stepNumber: string;
  title: string;
  description: string;
  snippetOrFile?: string;
  proTip?: string;
}

export interface ProductEditorialGuide {
  readTimeLabel: string;
  whyItMattersHeading: string;
  whyItMattersBody: string[];
  useCases: string[];
  setupHeading: string;
  setupIntro: string;
  setupSteps: ProductSetupStep[];
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  category: ProductCategory;
  badge: string;
  isFeatured?: boolean;
  isBestseller?: boolean;
  isFree?: boolean;
  creator: {
    name: string;
    avatarUrl: string;
    verified: boolean;
  };
  pricing: ProductPricing;
  specs: ProductSpecs;
  stats: {
    buyersCount: number;
    rating: number;
    reviewsCount: number;
  };
  summary30Sec: string[];
  whatsIncluded: string[];
  fileTree: ProductFileTreeNode[];
  editorialGuide: ProductEditorialGuide;
  previewMedia: {
    thumbnailUrl: string;
    galleryUrls: string[];
    demoVideoUrl?: string;
  };
  sections: ProductSection[];
}

export interface BundleIncludedItem {
  orderNumber: string;
  productId: string;
  productSlug: string;
  title: string;
  metaLabel: string;
}

export interface Bundle {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  coverImageUrl: string;
  totalAssetsLabel: string;
  savingsBadge: string;
  pricing: ProductPricing;
  includedItems: BundleIncludedItem[];
}

export interface ActivityFeedItem {
  id: string;
  buyerName: string;
  countryCode: string;
  actionLabel: string;
  productTitle: string;
  timeAgo: string;
}

export interface CartItem {
  itemId: string;
  itemType: "product" | "bundle";
  slug: string;
  title: string;
  thumbnailUrl: string;
  licenseTier: LicenseTier;
  unitPriceUsd: number;
  unitPriceInr: number;
}

export interface PurchasedLicenseItem {
  orderId: string;
  purchasedAt: string;
  itemId: string;
  itemType: "product" | "bundle";
  slug: string;
  title: string;
  licenseTier: LicenseTier;
  licenseKey: string;
  fileCountAndSize: string;
  downloadsUsed: number;
  maxDownloads: number;
}

export interface DownloadUrlResponse {
  signedUrl: string;
  expiresInSeconds: number;
  fileName: string;
}
