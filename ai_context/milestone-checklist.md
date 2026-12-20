# Project Milestone Checklist — KromaVault

> **Purpose:** Quick status tracker for humans and AI assistants. Shows clearly what is **already built** and what is **left to build**.
> **Rule:** Keep this file updated whenever a new feature, page, or phase is completed.

---

## Current Snapshot

- **Active App:** `user-store/` (Customer Storefront Frontend — Complete with mock data & simulated checkout)
- **Not Started Yet:** `admin-portal/` (Separate Admin Frontend) & `backend/` (Live API, Auth, Payments & Private File Storage)

---

## Milestone 1: Storefront Foundation (`user-store/`) — DONE
- [x] **Next.js App Setup:** Isolated Next.js App Router + TypeScript + Tailwind CSS project inside `user-store/`.
- [x] **Theme & Fonts:** Warm Dark editorial theme with serif (`Newsreader`), sans (`Plus Jakarta Sans`), and mono (`JetBrains Mono`) fonts.
- [x] **Global Multi-Currency (Razorpay):** Instant frosted currency selector supporting `USD ($)`, `INR (₹)`, `EUR (€)`, `GBP (£)`, `AED (د.إ)`, `SGD (S$)`, `AUD (A$)`, `CAD (C$)`, `CNY (¥)`, and `JPY (¥)` persisted in `localStorage`.
- [x] **Placeholder Brand Config:** Centralized brand settings (**KromaVault**) for easy one-file renaming later.
- [x] **Mock Catalog & Services:** 17 digital products (avatars, graphics, UI kits, AI systems & automation workflows), 3 curated bundles, live activity feed, and backend-ready service adapters.

---

## Milestone 2: Storefront Homepage & Discovery — DONE
- [x] **Unified Store Navbar & Spotlight Search (`⌘K`):** Consistent frosted navbar across **every page** (desktop links + decluttered mobile hamburger drawer for categories/currency/library/account, global `⌘K` Spotlight Search, currency switcher, Wishlist drawer badge, Cart counter, Library pill, and Account icon).
- [x] **All Products Catalog (`/explore`):** Unified 3-column grid with 9-item pagination (`PaginationControls`), highlighted `BUNDLE` tags, URL-synced `?category=`, `?tool=`, `?price=`, `?sort=`, `?page=` state, and `Filter` & `Sort` dropdowns aligned at the right end of the page title.
- [x] **Marketplace-Focused Hero Showcase:** Clean, uncluttered hero explaining the platform with instant trust highlights, `Explore Marketplace` & `Browse Bundles` CTAs, and an interactive 4-category discovery grid (`Digital Avatars`, `Graphics & Brand Kits`, `UI Kits & Templates`, `AI & Prompt Systems`) with no individual product clutter.
- [x] **Recently Viewed Strip:** Tracks and displays products the visitor recently opened.
- [x] **Roadmap-Style Mega Bundles:** Horizontal bundle cards showing included packs, asset counts, and bundle savings.
- [x] **3-Column Product Cards:** Preview frame, category badge, wishlist heart toggle, prominent clickable price pill (opens Express Buy Now or unlocks free packs), creator info, and quick add-to-cart button.
- [x] **Newsletter Subscription Section:** Frosted glass homepage opt-in card with Zod email validation, Toast feedback, and persistent subscribed state for promotional campaigns and offers.
- [x] **macOS Dock & Footer:** Floating bottom glass dock + editorial footer with Categories menu, social links, and `KromaVault` watermark.

---

## Milestone 3: Product & Bundle Pages (Store + Blog + Setup Guide) — DONE
- [x] **Product Detail Page (`/products/[slug]`):** 2-column editorial layout with reading progress bar, above-the-fold hero slider (`ProductHeroSlider`), 2x3 spec grid, `30 Second Summary`, `What's Inside` file-tree card, and Verified Buyer Reviews.
- [x] **Built-in Blog & Setup Guide:** Every product page includes a `Why Creators Use This` narrative, ideal use cases, and a step-by-step `How to Setup & Use` walkthrough (no separate blog needed).
- [x] **Sticky Purchase Rail + Scroll-Spy:** Right-side license tier selector (`Personal`, `Commercial`, `Studio`), `Buy Now` CTA, `Add to Cart`, and live Scroll-Spy section links that stay fixed while scrolling.
- [x] **Preview Lightbox Slider:** Full-screen visual preview modal with horizontal image slider, keyboard arrows, touch swipe, and `Esc` close support.
- [x] **Bundle Detail Page (`/bundles/[slug]`):** Dedicated bundle overview listing every included pack with unified license purchase.

---

## Milestone 4: Cart, Express Buy Now, Library & Legal Flows — DONE
- [x] **Slide-Over Cart & Wishlist Drawers:** Right-side glass drawers for both Cart (`Move to Wishlist`, `Remove`, subtotal, checkout) and Wishlist (`Move to Cart`, `Move All to Cart`, clickable price Buy Now, item count badge, and `/wishlist` link).
- [x] **1-Step Express Buy Now & Promo Codes:** Instant-buy modal + `/checkout` page both support promo codes (`LAUNCH20`, `CREATOR10`), remembered buyer email, and currency/license switching — triggered directly by clicking any product/bundle price pill or Buy Now button.
- [x] **Full Safe Checkout Page (`/checkout`):** Zod-validated buyer form, Razorpay payment methods (`Global & Indian Cards`, `UPI / QR`, `Netbanking & Wallets`), global currency selector, promo discount breakdown, and order summary.
- [x] **My Vault & Downloads (`/library`):** iOS segmented tabs (`Downloads` | `Wishlist`), copyable license keys (`KV-...`), download counters, and simulated signed download tokens.
- [x] **Glass Toasts, Wishlist, Auth UI & Legal Pages:** Floating glass toast feedback + `/wishlist`, dedicated Sign In / Create Account UI (`/login` & `/signup` featuring Google OAuth button, Phone Number 6-digit OTP verification flow, and Email Magic Link — ready for Backend Auth wiring), `/legal/license`, `/legal/privacy`, and `/legal/terms`.

---

## Milestone 5: Apple-Grade UI Polish & Responsiveness — DONE
- [x] **Glassmorphism, Skeleton Loaders & Motion:** Frosted `backdrop-blur` vibrancy, route-level `loading.tsx` + `<Suspense>` shimmer skeletons (`PageSkeletons`), async action spinners (`QuickBuyModal`, checkout, download links), media shimmer frames, and `prefers-reduced-motion` support.
- [x] **Mobile & iOS Feel:** Safe-area bottom padding for iPhone notch/home bar, mobile bottom-sheet modals, and clean layout from 320px phones to 4K monitors.
- [x] **SEO, Sitemap & Error Recovery:** Dynamic `generateMetadata()` + OpenGraph/Twitter previews on product & bundle pages, `/sitemap.xml` & `/robots.txt`, and branded 404 (`not-found.tsx`) & global error boundary (`error.tsx`).
- [x] **Build Verification:** `tsc --noEmit`, `eslint`, and `next build` verified with zero errors; zero imports from `ai_context/`.

---

## Milestone 6: Content & Real Media Replacement — PENDING
- [ ] **Real Product Artwork:** Replace placeholder SVG previews in `user-store/public/images/` with real high-res product renders, screenshots, and demo videos.
- [ ] **Final Brand Identity:** Replace placeholder **KromaVault** name, domain, logo, and support email in `user-store/src/config/brand.ts`.

---

## Milestone 7: Separate Admin Portal (`admin-portal/`) — COMPLETED
- [x] **Isolated Admin App:** Created standalone Next.js 16 app in `/Users/Zeus/Desktop/digitalstore/admin-portal/` running on port `3001` (`ADMIN_ORIGIN` CSRF + strict `role === "admin"` session guards on all `/admin/*` endpoints).
- [x] **Product & Bundle Manager:** Forms to add/edit products & bundles, `USD`/`INR` pricing, visibility toggles, and direct `.zip` uploads to private storage (`/downloads/admin/upload-url`).
- [x] **Sales, Promos & License Dashboard:** Grouped revenue overview KPIs, searchable order logs, email receipt status, license revocation controls (`Revoke`/`Restore`), product-scoped promo builder (`All` vs `Selected` SKUs), newsletter CSV export, and audit trail.

---

## Milestone 8: Secure Backend & Live Launch (`backend/`) — IN PROGRESS
- [x] **Isolated Auth Backend (`backend/`):** Hono + TypeScript + Zod server with Google OAuth PKCE, Phone OTP (`MSG91`/`Twilio` via Supabase + Turnstile + sliding-window rate limits + 5-attempt lockout), scanner-safe Email Magic Link, `HttpOnly` cookie sessions (`__Host-kv_session` in prod), CSRF Origin guard, PostgreSQL RLS migration (`001_auth_rls.sql`), and 10 auth security tests wired into `user-store/` (`AuthContext`, `StoreNavbar`, `/login`, `/signup`, `/auth/verify-email`).
- [x] **Real Razorpay Order & Webhook System (`backend/`):** Server-authoritative DB catalog pricing & promo codes (`002_razorpay_catalog_orders.sql`), `POST /payments/razorpay/create-order` (zero client price trust, minor-unit math), `POST /payments/razorpay/verify`, raw-body HMAC-SHA256 `POST /payments/razorpay/webhook` (amount check + idempotency + cryptographic license issuance), `GET /payments/licenses`, `/api/payments/*` rewrite, and 9 Razorpay security tests.
- [x] **Private Storage & 5-Minute Signed Downloads (`backend/`):** Non-public archive bucket (`003_private_storage_downloads.sql` — Supabase Private Storage + zero-dependency Cloudflare R2 / AWS S3 SigV4 signer in `storage.ts`), atomic `claim_license_download` RPC (verifies login ownership + paid status + `5` max download cap), `POST /downloads/sign` (300s attachment URL + rollback on failure), `POST /downloads/admin/upload-url` (`admin` role only), `/api/downloads/*` proxy, and 6 storage/download security tests.
- [x] **Catalog & Newsletter PostgreSQL APIs (`backend/`):** Extended `catalog_items` & privacy-locked `newsletter_subscribers` migration (`004_catalog_details_and_newsletter.sql`), `seed:catalog` CLI script, `GET /catalog/products`, `GET /catalog/bundles`, `POST /catalog/admin/upsert`, `POST /newsletter/subscribe` & `/newsletter/unsubscribe`, `/api/catalog/*` + `/api/newsletter/*` proxies, DB-first `catalogService` + live `NewsletterSection`, and 5 security tests.
- [x] **Turnstile Bot Check & Upstash Redis Rate Limiting (`backend/` & `user-store/`):** Dark Cloudflare Turnstile widget (`TurnstileWidget.tsx`) protecting `AuthPortalClient.tsx` (Phone OTP Send, Resend, & Email Magic Link) and `NewsletterSection.tsx`, plus distributed Upstash Redis REST pipeline rate limiting & atomic 5-attempt OTP lockouts in `rateLimit.ts` (with bounded in-memory dev fallback).
- [x] **Auth-Gated Storefront UX & Unified Account Menu (`user-store/`):** Guest visitors see only Search, Currency, and Sign In in `StoreNavbar` and `FloatingBottomDock`; standalone `Library` button removed; Account dropdown & Mobile Drawer unify User Info, My Downloads & Licenses (`/library`), Saved Wishlist (`/wishlist`), Account & Security (`/account`), and Sign Out; Add to Cart, Wishlist, Freebies, Buy Now, and protected routes enforce login with safe `?next=` return redirects.
- [x] **Wishlist & Cart DB Sync, Automatic Email Receipts & Product-Scoped Promos:** Added PostgreSQL migration `005` (`user_cart_items`, `user_wishlists` sync, `promo_codes` `scope` + `applicable_item_ids`, & `orders.receipt_sent_at`), `/account/*` Wishlist/Cart APIs synced into `LibraryContext` & `CartContext`, idempotent Resend transactional order receipt emails (`receiptEmail.ts`), and `POST /payments/promo/preview` + `computeAuthoritativeOrderTotals` discounting strictly eligible products.
- [ ] **Connect Live Production Env Keys:** Populate `backend/.env` (Supabase, Google OAuth, MSG91/Twilio, Turnstile Secret, Upstash Redis, Razorpay, Resend) & `user-store/.env.local` (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`), run migrations `001`–`005`, and run `npm --prefix backend run seed:catalog`.
- [x] **Switch Storefront Checkout UI to Live Razorpay Popup & Auto-Download:** Wired `checkout/page.tsx`, `QuickBuyModal.tsx`, and freebie unlocks (`ProductCard`, `ProductDetailClient`, `WishlistDrawer`) through shared `useStoreCheckout` + `executeStoreCheckout` (server order creation, Razorpay Checkout JS SDK popup, HMAC signature verify, & DB license sync), plus automatic `.zip` download trigger with re-download support on `/library?unlocked=1`.

---

## Milestone 9 (Future Phase): Multi-Seller Creator Marketplace — PLANNED
- [ ] **Creator Onboarding & Roles:** Add `seller` role, KYC/payout details, public `/creators/[slug]` storefronts, and admin approval workflow (`pending_review` / `approved` / `rejected`).
- [ ] **Seller-Scoped Catalog & Storage:** Add `seller_id` ownership across `catalog_items` & `order_items` plus seller-scoped private archive uploads.
- [ ] **Commission Splits & Payouts:** Track platform fee vs seller net earnings in a payout ledger (manual/scheduled settlements first, or Razorpay Route later) with a 7–14 day chargeback hold window.
