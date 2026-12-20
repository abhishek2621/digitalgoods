# 04 — Future Separation (`admin-portal/` & `backend/`) & API Contracts

> **Current Phase:** Do **NOT** build `admin-portal/` or `backend/` yet.
> This file defines the **strict separation boundaries** and **TypeScript API contracts** so `user-store/` frontend works seamlessly today with mocks and plugs into `backend/` later without UI rewrites.

---

## 1. Strict Separation Blueprint

### `admin-portal/` (Future Phase 2 — Completely Separate Frontend)
- Will live in `/Users/Zeus/Desktop/digitalstore/admin-portal/` with its own `package.json`, auth session, and deployment URL (e.g., `admin.kromavault.store`).
- **Planned Features (for later):**
  - Admin-only login & role verification
  - Product Studio: Create/edit products, pricing (`USD` & `INR`), previews, file-tree specs, and upload `.zip` assets directly to private storage via presigned upload URLs
  - Bundle Builder: Group products into roadmap-style bundles & set bundle discounts
  - Sales & Revenue Analytics (`USD` / `INR` breakdown, top-selling avatars/kits)
  - Order Logs, License Key Revocation, and Download Audit Trails

### `backend/` (Future Phase 3 — Completely Separate API & Security Layer)
- Will live in `/Users/Zeus/Desktop/digitalstore/backend/` (or dedicated API service).
- **Planned Security Architecture (for later):**
  - **Private Object Storage:** Cloudflare R2 / AWS S3 / Supabase Private Bucket (zero public URLs for paid `.zip` files)
  - **Signed Download URLs:** Backend verifies ownership (`userId` + `order.status === 'paid'` + `downloadCount < maxDownloads`) and returns a 5-minute expiring signed URL
  - **Verified Webhooks:** Stripe (global) & Razorpay (India UPI/Cards) or Merchant-of-Record (Lemon Squeezy / Polar) webhook HMAC verification — never trusting client-submitted prices
  - **Rate Limiting & Audit Logging:** Protect auth, checkout, and download endpoints

---

## 2. Shared Data Contracts (`user-store/src/types/store.ts`)

`user-store/src/services/` must implement these exact contracts using mock data now, and swap to `fetch()` calls when `backend/` is built:

```ts
export type CurrencyCode = "USD" | "INR";

export type ProductCategory =
  | "digital-avatars"
  | "graphics-kits"
  | "ui-templates"
  | "ai-systems";

export type LicenseTier = "personal" | "commercial" | "studio";

export interface ProductPricing {
  usd: number;
  inr: number;
  commercialMultiplier: number; // e.g. 1.8x
  studioMultiplier?: number;    // e.g. 3.0x
  compareAtUsd?: number;
  compareAtInr?: number;
}

export interface ProductSpecs {
  licenseSummary: string;
  fileFormats: string[];        // e.g. [".VRM", ".BLEND", ".PNG"]
  fileCountAndSize: string;     // e.g. "48 Files · 1.2 GB"
  updatedAt: string;            // e.g. "Dec 2026"
  compatibility: string;        // e.g. "Blender, Unity, Figma"
  deliveryMethod: string;       // e.g. "Instant Secure Zip"
}

export interface ProductSection {
  id: string;
  stepNumber: string;           // e.g. "01"
  title: string;
  summary: string;
  checklist: string[];
  highlightedFiles?: string[];  // Rendered as monospace pills
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  category: ProductCategory;
  badge: string;                // e.g. "3D / VRM", "Bestseller", "Free"
  isFeatured?: boolean;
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
  previewMedia: {
    thumbnailUrl: string;
    galleryUrls: string[];
    demoVideoUrl?: string;
  };
  sections: ProductSection[];
}

export interface Bundle {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  coverImageUrl: string;
  totalAssetsLabel: string;     // e.g. "6 packs · 180+ assets"
  savingsBadge: string;         // e.g. "Save 40%"
  pricing: ProductPricing;
  includedItems: {
    orderNumber: string;        // "01", "02", ...
    productId: string;
    productSlug: string;
    title: string;
    metaLabel: string;          // e.g. "42 files · VRM + Blend"
  }[];
}

export interface CartItem {
  itemId: string;               // productId or bundleId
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
```
