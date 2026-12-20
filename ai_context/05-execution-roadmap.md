# 05 — Execution Roadmap (`user-store/` First)

Follow these phases sequentially. **Do not skip ahead to `admin-portal/` or `backend/` until `user-store/` is visually verified and complete.**

---

## Phase 1: Initialize `user-store/` & Design Tokens
- [ ] Scaffold Next.js (App Router, TypeScript, Tailwind CSS) inside `/Users/Zeus/Desktop/digitalstore/user-store/`.
- [ ] Install `lucide-react` and `zod`.
- [ ] Configure Google Fonts (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`) in `src/app/layout.tsx`.
- [ ] Set up Warm Dark (default) and Warm Light CSS variables in `src/app/globals.css` matching `02-design-system-and-ui-guide.md`.
- [ ] Create `src/config/brand.ts` (`KromaVault` placeholder) and `src/config/currency.ts` (`USD` + `INR`).
- [ ] Build `src/types/store.ts` from `04-future-admin-and-backend-contracts.md`.

**Check:** `npm run build` succeeds cleanly with zero TypeScript errors.

---

## Phase 2: Mock Catalog, Context Providers & Service Layer
- [ ] Create `src/data/mockProducts.ts` with 12+ realistic products across `digital-avatars`, `graphics-kits`, `ui-templates`, and `ai-systems` (including 1 free lead-magnet pack).
- [ ] Create `src/data/mockBundles.ts` with 3 curated mega-bundles (e.g., *AI Creator Avatar Studio*, *Brand & Motion Pro Bundle*, *SaaS Launch UI Kit Bundle*).
- [ ] Create `src/data/mockActivity.ts` for the Hero glassmorphic Trending/Live Drops panel.
- [ ] Implement `CurrencyContext`, `ThemeContext`, `CartContext`, and `LibraryContext` (with `localStorage` persistence).
- [ ] Implement `src/services/catalogService.ts`, `checkoutService.ts`, and `downloadService.ts` using mock adapters.

**Check:** Switching `USD` ↔ `INR` updates formatted prices cleanly (`$29` ↔ `₹2,499`).

---

## Phase 3: Storefront Layout & Homepage (`/`)
- [ ] Build `TopNavbar.tsx` (logo, centered pill search, currency toggle, theme toggle, Cart & Login pills).
- [ ] Build `CategoryFilterBar.tsx` (`ALL`, `BUNDLES`, `AVATARS`, `GRAPHICS`, `UI KITS`, `AI & PROMPTS`, `BESTSELLERS`, `FREEBIES`).
- [ ] Build `HeroShowcase.tsx` (atmospheric artwork banner + glassmorphic Trending/Live Drops card).
- [ ] Build `RecentlyViewedStrip.tsx`.
- [ ] Build `BundleShowcaseCard.tsx` (Roadmap-style horizontal card: left artwork cover + right numbered item list).
- [ ] Build `ProductCard.tsx` (3-col cards with category pill, wishlist heart button, price/file badge, creator & stats).
- [ ] Build `FloatingBottomDock.tsx` and `EditorialFooter.tsx` (3 columns + giant subtle watermark wordmark).
- [ ] Wire live search and category filtering on `/` and `/explore`.

**Check:** Compare rendered homepage against `reference_images/homepage/` for spacing, contrast, typography, and glassmorphic dock alignment.

---

## Phase 4: Editorial Product Detail Page (`/products/[slug]`) & Bundle Page (`/bundles/[slug]`)
- [ ] Build `ProductHeaderBar.tsx` (back button, scroll progress bar, cart/login pill).
- [ ] Build 2-column layout with `StickyPurchaseRail.tsx` (Personal/Commercial/Studio license selector, dynamic price, Buy Now & Add to Cart, section jump-links).
- [ ] Build `ProductSpecGrid.tsx` (2x3 grid: `LICENSE`, `FILES`, `UPDATED`, `PRICE`, `COMPATIBILITY`, `DELIVERY`).
- [ ] Build `30 Second Summary`, `WhatsInsideCard.tsx` (visual file-tree diagram card), gallery/video preview modal, and `ProductAccordion.tsx` (`01`–`04` expandable sections).
- [ ] Build `/bundles/[slug]` reusing the editorial layout + showing all included items & combined savings.

**Check:** Compare rendered product page against `reference_images/digital_product_page/` for serif heading hierarchy, spec grid clarity, accordion rhythm, and sticky rail usability.

---

## Phase 5: Cart Drawer, Safe Checkout UI, Library & Legal Pages
- [ ] Build `CartDrawer.tsx` (slide-over drawer with license badge, remove item, currency-aware subtotal).
- [ ] Build `/checkout` (email input with Zod validation, order & license summary, payment method selector UI for Cards/UPI/Global, security trust badges, simulated instant unlock).
- [ ] Build `/library` (purchased products & bundles, generated license keys with copy button, simulated secure zip download flow).
- [ ] Build `/wishlist`, `/login`, and `/legal/*` (`license`, `privacy`, `terms`) pages.

**Check:** Full end-to-end user test: Browse → Filter → Open Product → Switch `USD`/`INR` → Select Commercial License → Add to Cart → Checkout → Verify unlocked License Key in `/library` → Delete `ai_context/` mentally (verify zero imports from `ai_context/`).

---

## Phase 6 (Later — Separate): `admin-portal/` & `backend/`
- Build standalone `admin-portal/` in `/Users/Zeus/Desktop/digitalstore/admin-portal/`.
- Build standalone `backend/` (Postgres + Auth + Private R2/S3 storage + Stripe/Razorpay webhooks + Signed URLs) and swap `user-store/src/services/` adapters from mock to live API endpoints.
