# 06 — Platform Architecture, Features & Tech Stack (`KromaVault`)

> **Purpose:** Complete human-readable overview of every feature implemented across `user-store/` and `backend/`, how each flow works end-to-end, and the exact technologies & security models powering them.

---

## 1. Tech Stack Overview

| Layer | Technologies Used | Location |
| :--- | :--- | :--- |
| **Storefront Frontend** | **Next.js `16.5.3` (App Router + Turbopack + Cache Components)**, **React `19.3.1`**, **TypeScript `5`**, **Tailwind CSS v4 (`@tailwindcss/turbopack`)**, **Lucide React**, **Zod `4.6.7`** | `/user-store` |
| **Auth & Payments Backend** | **Node.js `22`**, **Hono `4.7.4`**, **`@hono/node-server`**, **TypeScript `5.8`**, **Zod `4.6.7`**, **`libphonenumber-js`**, **Node `crypto` (HMAC-SHA256 + CSPRNG)** | `/backend` |
| **Database & Identity** | **Supabase Auth** (Google OAuth PKCE, Phone SMS via MSG91/Twilio, Magic Link) + **PostgreSQL** with strict **Row-Level Security (RLS)** | `/backend/supabase/migrations/` |
| **Payments** | **Razorpay REST API** (10 global & Indian currencies, minor-unit math, raw-body webhook HMAC verification) | `/backend/src/routes/payments.ts`, `/backend/src/lib/razorpay.ts` |
| **Automated Testing** | **Vitest `5.1.2`**, **ESLint `10`**, **TypeScript `tsc --noEmit`** | `/backend/tests/`, `/user-store` |

---

## 2. Storefront Features & How They Work (`user-store/`)

### A. Discovery, Catalog & Multi-Currency (`/` & `/explore`)
- **Homepage (`StorefrontHomeClient.tsx`):**
  - **Marketplace Hero (`HeroShowcase.tsx`):** 4-category glassmorphic discovery tiles (`Digital Avatars`, `Graphics & Brand Kits`, `UI Kits & Templates`, `AI & Prompt Systems`) + 3-column symmetric frosted trust bar (`Instant Zip`, `Verified Keys`, `Razorpay Safe`).
  - **Recently Viewed Strip (`RecentlyViewedStrip.tsx`):** Automatically tracks opened product slugs in `LibraryContext` (`kv_recent_views`).
  - **Curated Mega-Bundles (`BundleShowcaseCard.tsx`):** Full-cover clickable bundle cards showing included packs, savings badges, wishlist heart, clickable Buy Now price badge, and cart add.
  - **Newsletter Opt-In (`NewsletterSection.tsx`):** Frosted glass subscription card validated by Zod and persisted in `kv_newsletter_email`.
- **All Products Catalog (`/explore`):**
  - Combines all 17 digital products and 3 curated bundles (`ExploreCatalogClient.tsx`) with `ITEMS_PER_PAGE = 9` pagination (`PaginationControls.tsx`).
  - Filter by Category, Tool/Format (`3D`, `Figma`, `Next.js`, `Canva`, `AI`), Price Tier (`Free`, currency-aware `Budget`, `Premium`), and Sort order (`Featured`, `Most Popular`, `Price Low ↔ High`) — all **URL-synced** (`?category=...&tool=...&price=...&sort=...&page=...`) so browser Back/Forward works naturally.
- **Global Spotlight Search (`⌘K`):** Keyboard-navigable search modal (`SpotlightSearchModal.tsx`) searching across products & bundles instantly.
- **10-Currency Switcher (`CurrencyContext.tsx`, `src/config/currency.ts`):** Instant switching across `USD`, `INR`, `EUR`, `GBP`, `AED`, `SGD`, `AUD`, `CAD`, `CNY`, and `JPY` with static FX conversion (`INR` uses explicit curated INR prices).

### B. Product & Bundle Detail Pages (`/products/[slug]` & `/bundles/[slug]`)
- **Product + Built-In Blog/Setup Guide (`ProductDetailClient.tsx`):**
  - Top horizontal reading progress hairline in `StoreNavbar`.
  - Interactive hero image slider (`ProductHeroSlider.tsx`) with click-to-open full-screen lightbox slider (`QuickPreviewModal.tsx` supporting keyboard arrows & touch swipe).
  - 2x3 Spec Grid (`ProductSpecGrid.tsx`) with clickable `PRICE` pill triggering Buy Now.
  - Editorial `30 Second Summary`, `What's Inside` visual file-tree (`WhatsInsideCard.tsx`), expandable deep-dive sections (`ProductAccordion.tsx`), step-by-step `HowToSetupGuide.tsx`, and `VerifiedReviewsSection.tsx`.
  - **Sticky Purchase Rail (`StickyPurchaseRail.tsx`):** Follows scroll on desktop (`Personal` / `Commercial` / `Studio` license tier switcher + live `IntersectionObserver` Scroll-Spy jump links), paired with a floating bottom quick-buy dock on mobile/desktop.

### C. Slide-Over Drawers, Express Buy & Vault (`/library`)
- **Cart Drawer (`CartDrawer.tsx`) & Wishlist Drawer (`WishlistDrawer.tsx`):** Both slide in smoothly from the right side with `Esc`/backdrop dismissal, `Move to Wishlist` / `Move to Cart` transfers, and clickable price Buy Now triggers.
- **Clickable Price Express Buy (`QuickBuyModal.tsx`):** Clicking any product/bundle price opens a portal-rendered Express Checkout dialog (`LAUNCH20` / `CREATOR10` promo codes, currency-aware totals, remembered email; free packs unlock straight into `/library`).
- **Vault & Downloads (`/library`):** Segmented tabs (`Downloads` | `Wishlist`), copyable license keys (`KV-...`), download counter display (`5` max per license), and async download token UI.
- **SEO, Skeletons & Error Recovery:** Dynamic `generateMetadata()` + OpenGraph cards on product/bundle routes, `/sitemap.xml`, `/robots.txt`, route-level `loading.tsx` + `<Suspense>` shimmer skeletons (`PageSkeletons.tsx`), branded `not-found.tsx`, and `error.tsx`.

---

## 3. Security Backend & How It Works (`backend/`)

### A. Same-Origin Cookie Proxy & XSS Defense
- `user-store/next.config.ts` rewrites `/api/auth/*` and `/api/payments/*` to `backend/` (`BACKEND_URL`, default `http://127.0.0.1:4000`).
- **Zero tokens in `localStorage`:** Auth sessions use `HttpOnly`, `SameSite=Lax` cookies (`__Host-kv_access` & `__Host-kv_refresh` in production) with `Cache-Control: no-store` on auth routes and `Origin` header CSRF verification (`createCsrfOriginGuard`).

### B. Authentication Flows (`Google OAuth PKCE`, `Phone OTP`, `Email Magic Link`)
1. **Google OAuth (`/auth/google/start` -> `/auth/google/callback`):**
   - Server generates a 32-byte PKCE `code_verifier` + `S256` `code_challenge`, stored in an HMAC-signed `HttpOnly` cookie (`kv_oauth_tx`).
   - On callback, exchanges `code + code_verifier` server-to-server with Supabase Auth, enforces `email_confirmed_at`, sets `HttpOnly` session cookies, and sanitizes redirects (`sanitizeReturnPath`) to prevent Open Redirects.
2. **Phone Number OTP (`/auth/phone/send-otp` & `/auth/phone/verify-otp`):**
   - Normalizes numbers to E.164 via `libphonenumber-js`.
   - Frontend renders a dark-themed **Cloudflare Turnstile** widget (`TurnstileWidget.tsx` + `NEXT_PUBLIC_TURNSTILE_SITE_KEY`) inside `AuthPortalClient.tsx` (including OTP Resend) and `NewsletterSection.tsx` with automatic token reset on retry.
   - Server verifies `TURNSTILE_SECRET_KEY` and enforces distributed **Upstash Redis REST API** rate limits (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, with bounded in-memory dev fallback): `TRUST_PROXY`-aware IP limit (`15 / 15m`), `45s` phone cooldown, `3 / 15m` & `8 / 24h` SMS caps, and atomic **5-attempt challenge lockout**.
3. **Scanner-Safe Email Magic Link (`/auth/email/magic-link` & `/auth/verify-email`):**
   - Email link routes to `/auth/verify-email`, which submits an explicit **POST** to `/api/auth/email/verify` so email security scanners (`GET`) cannot consume one-time login tokens.
4. **PostgreSQL Row-Level Security (`001_auth_rls.sql`):**
   - Every user profile defaults to `role = 'buyer'`; column-level `REVOKE ALL` + `GRANT UPDATE (full_name, avatar_url, updated_at)` makes privilege escalation to `'admin'` impossible from client requests.

### C. Server-Authoritative Razorpay Payment System (`002_razorpay_catalog_orders.sql` & `routes/payments.ts`)
1. **Create Order (`POST /payments/razorpay/create-order`):**
   - Requires verified `HttpOnly` user session + CSRF Origin check.
   - Client submits **only** `itemId`, `licenseTier`, `currency`, and optional `promoCode` — **frontend prices are ignored**.
   - Server loads exact USD/INR prices and multipliers from `public.catalog_items` and promos from `public.promo_codes`, computes exact integer minor units (e.g. paise/cents, or `1x` for zero-decimal `JPY`), creates a Razorpay order via Razorpay REST API, and stores a `pending` order + locked `order_items` in PostgreSQL.
2. **Client-Return Verification (`POST /payments/razorpay/verify`):**
   - Validates `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)`, checks order ownership (`user_id = user.id`), fetches payment directly from `https://api.razorpay.com/v1/payments/:id` to verify `status === "captured"` and `amount === total_minor`, then atomically marks the order `paid` and issues CSPRNG commercial license keys (`KV-ASST-...` / `KV-BNDL-...`).
3. **Authoritative Razorpay Webhook (`POST /payments/razorpay/webhook`):**
   - Verifies `x-razorpay-signature` (`HMAC-SHA256`) strictly against the **raw unparsed body** using `crypto.timingSafeEqual`.
   - Enforces idempotency via `public.payment_webhook_events`, verifies `paidAmount === order.total_minor` & currency match, and safely unlocks licenses even if the buyer closes their browser mid-checkout.

### D. Private File Storage & 5-Minute Signed Downloads (`003_private_storage_downloads.sql`, `lib/storage.ts`, `routes/downloads.ts`)
1. **Non-Public Bucket (`vault-releases`) & Path Safety:**
   - Paid `.zip` archives live strictly inside a private bucket (`public = false` in Supabase Storage, or private Cloudflare R2 / AWS S3 bucket) mapped server-side in `public.asset_storage_objects`. Path traversal (`..`) and non-`.zip` keys are blocked (`sanitizeArchiveObjectKey`).
2. **Buyer Signed Download (`POST /downloads/sign`):**
   - Enforces CSRF Origin check, IP rate limit, and authenticated `HttpOnly` session (`401` if not logged in).
   - Executes atomic SQL RPC `claim_license_download(user_id, license_key)` — simultaneously confirming license ownership, non-revoked status, `orders.status = 'paid'`, and `downloads_used < max_downloads` (`5`) under a row lock to prevent parallel race over-downloads.
   - Issues a **5-minute (`300s`) temporary attachment signed URL** (`Supabase Storage` or `AWS SigV4` for R2/S3) and logs to `download_audit_logs` (rolling back quota credit automatically if signing fails).
3. **Admin Upload Endpoint (`POST /downloads/admin/upload-url`):**
   - Strictly restricted to `user.role === "admin"` (`403` for buyers) to generate short-lived presigned `.zip` upload URLs for the private bucket.

### E. PostgreSQL Catalog & Newsletter APIs (`004_catalog_details_and_newsletter.sql`, `routes/catalog.ts`, `routes/newsletter.ts`)
1. **DB-Driven Catalog (`GET /catalog/products`, `GET /catalog/bundles`, `POST /catalog/admin/upsert`):**
   - `public.catalog_items` stores full product specs, file trees, editorial guides, preview media, and bundle structures in PostgreSQL (seeded via `npm --prefix backend run seed:catalog`).
   - Storefront Server Components (`/` and `/explore`, `/products/[slug]`, `/bundles/[slug]`) read from PostgreSQL via `catalogService.ts` with 60s revalidation and seamless fallback to `MOCK_PRODUCTS`/`MOCK_BUNDLES` when offline.
2. **Privacy-Locked Newsletter (`POST /newsletter/subscribe`, `POST /newsletter/unsubscribe`):**
   - `public.newsletter_subscribers` revokes all `anon`/`authenticated` `SELECT` permissions so email lists cannot be scraped.
   - `POST /newsletter/subscribe` enforces CSRF Origin check, IP rate limit, Turnstile verification, Zod email normalization, and generates a 256-bit `unsubscribe_token`.
