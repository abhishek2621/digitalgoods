# 03 — User Storefront Architecture (`user-store/`)

This document defines the exact folder structure, routes, state management, and component organization for the **customer-facing frontend (`user-store/`)**.

---

## 1. Directory & File Structure (`user-store/`)

Every folder and filename is self-explanatory so any developer or AI assistant can navigate instantly:

```text
user-store/
├── public/
│   ├── images/
│   │   ├── hero/                    # Hero banner visuals
│   │   ├── products/                # Product preview thumbnails & gallery images
│   │   └── bundles/                 # Bundle cover artwork
│   └── icons/
├── src/
│   ├── app/                         # Next.js App Router pages
│   │   ├── layout.tsx               # Root layout (fonts, ThemeProvider, CurrencyProvider, CartProvider)
│   │   ├── globals.css              # Design tokens (--bg-canvas, --bg-surface, glass utilities)
│   │   ├── page.tsx                 # Homepage (Hero, Recently Viewed, Bundles, Category Grids)
│   │   ├── explore/
│   │   │   └── page.tsx             # Full filterable & searchable catalog page
│   │   ├── products/
│   │   │   └── [slug]/
│   │   │       └── page.tsx         # Editorial Product Detail Page (2-column + sticky rail + dock)
│   │   ├── bundles/
│   │   │   └── [slug]/
│   │   │       └── page.tsx         # Dedicated Bundle Detail Page
│   │   ├── checkout/
│   │   │   └── page.tsx             # Clean safe checkout UI (email, license summary, payment method UI)
│   │   ├── library/
│   │   │   └── page.tsx             # "My Purchases & Downloads" (unlocked items, license keys, download buttons)
│   │   ├── wishlist/
│   │   │   └── page.tsx             # Saved / favorited products
│   │   ├── login/
│   │   │   └── page.tsx             # Customer sign-in / magic-link UI
│   │   └── legal/
│   │       ├── license/page.tsx     # Personal vs Commercial License terms
│   │       ├── privacy/page.tsx     # Privacy Policy
│   │       └── terms/page.tsx       # Terms of Service
│   │
│   ├── components/
│   │   ├── ui/                      # Reusable primitives: PillButton, Badge, Accordion, GlassCard, Modal
│   │   ├── layout/
│   │   │   ├── TopNavbar.tsx        # Logo, Search bar, Currency/Theme toggles, Cart/Login
│   │   │   ├── CategoryFilterBar.tsx# Horizontal scrollable filter pills
│   │   │   ├── FloatingBottomDock.tsx# Signature glass bottom dock (context-aware links)
│   │   │   └── EditorialFooter.tsx  # 3-column links + oversized subtle brand watermark
│   │   ├── storefront/
│   │   │   ├── HeroShowcase.tsx     # Featured drop banner + Live Trending glass feed
│   │   │   ├── RecentlyViewedStrip.tsx
│   │   │   ├── BundleShowcaseCard.tsx# Roadmap-style horizontal bundle card
│   │   │   ├── ProductCard.tsx      # 3-col product card with heart wishlist & price badge
│   │   │   └── CartDrawer.tsx       # Slide-over shopping cart drawer
│   │   └── product-detail/
│   │       ├── ProductHeaderBar.tsx # Back arrow + reading progress bar + cart pill
│   │       ├── ProductSpecGrid.tsx  # 2x3 metadata grid (License, Files, Updated, Price, Compatibility, Delivery)
│   │       ├── WhatsInsideCard.tsx  # Visual file-tree / architecture preview diagram
│   │       ├── ProductAccordion.tsx # Expandable step-like sections (Files, License, Setup, FAQ)
│   │       ├── StickyPurchaseRail.tsx# Right-hand license selector + Buy Now + section outline
│   │       └── QuickPreviewModal.tsx# Interactive lightbox for gallery/file previews
│   │
│   ├── config/
│   │   ├── brand.ts                 # Centralized brand name (KromaVault), taglines, links
│   │   └── currency.ts              # Supported currencies (USD, INR, extensible) & formatter config
│   │
│   ├── context/
│   │   ├── StoreProviders.tsx       # Combined wrapper for Layout
│   │   ├── CurrencyContext.tsx      # Active currency (`USD` | `INR`) + persisted preference
│   │   ├── ThemeContext.tsx         # `dark` (default) | `light` theme toggle
│   │   ├── CartContext.tsx          # Cart items (with selected license tier), add/remove/clear
│   │   └── LibraryContext.tsx       # Wishlist IDs, Recently Viewed slugs, Simulated Purchased Orders
│   │
│   ├── data/                        # Rich realistic mock catalog (replaced/synced when backend arrives)
│   │   ├── mockProducts.ts          # 12–16 realistic digital avatars, graphics, UI kits, AI packs
│   │   ├── mockBundles.ts           # 3–4 curated mega-bundles
│   │   └── mockActivity.ts          # Live/trending feed items for Hero glass card
│   │
│   ├── services/                    # Clean API adapter boundary (Mock now -> Real fetch later)
│   │   ├── catalogService.ts        # getProducts(), getProductBySlug(), getBundles(), searchCatalog()
│   │   ├── checkoutService.ts       # createCheckoutSession() (simulates order + unlocks in Library)
│   │   └── downloadService.ts       # requestSignedDownloadUrl() (simulated secure token flow)
│   │
│   ├── lib/
│   │   ├── formatPrice.ts           # Currency formatter for USD ($29) & INR (₹2,499)
│   │   ├── searchFilter.ts          # Client-side search & tag filtering helper
│   │   └── cn.ts                    # Tailwind class merge helper
│   │
│   └── types/
│       └── store.ts                 # Product, Bundle, LicenseTier, CartItem, Order, DownloadToken
│
├── package.json
├── tsconfig.json
└── tailwind.config.ts
```

---

## 2. Core User Flows (Frontend Phase)

1. **Discovery Flow (`/` & `/explore`):**
   - User lands on warm-dark Editorial Storefront → sees Featured Drop Hero + Trending panel → browses Mega-Bundles or Category Grids (`AVATARS`, `GRAPHICS`, `UI KITS`, `AI & PROMPTS`) → switches currency (`USD $` ↔ `INR ₹`) or theme (`Dark` ↔ `Light`) anytime.
2. **Evaluation Flow (`/products/[slug]`):**
   - User reads `30 Second Summary`, inspects 2x3 `ProductSpecGrid`, views visual file breakdown (`WhatsInsideCard`) + gallery preview, checks compatibility & license terms inside `ProductAccordion`, toggles `Personal` vs `Commercial` license in `StickyPurchaseRail`, and clicks `Add to Cart` or `Buy Now`.
3. **Safe Checkout & Instant Library Unlock (`/checkout` → `/library`):**
   - User sees order summary, selected license tier, total in chosen currency (`USD` or `INR`), and trust indicators (*"256-bit Encrypted · Verified License Key · Instant Download"*).
   - In frontend-only phase, submitting simulated checkout creates a mock `Order` with generated License Keys (e.g., `KV-AVTR-8F92-X410`) and immediately unlocks the items inside `/library` so the complete end-to-end UX can be tested and demonstrated!
