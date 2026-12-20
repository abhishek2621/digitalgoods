# 00 — Master Instructions & Engineering Rules

This document defines the non-negotiable architectural boundaries, conventions, and development rules for the **KromaVault** digital store workspace (`/Users/Zeus/Desktop/digitalstore`).

---

## 1. Strict Workspace Separation Rules

The root workspace is divided into completely independent top-level directories:

```text
digitalstore/
├── ai_context/          # [DELETABLE] Documentation, specs, and execution plans ONLY
├── reference_images/    # [REFERENCE] UI inspiration screenshots (homepage & product page)
├── user-store/          # [PHASE 1 - ACTIVE] Customer-facing Digital Storefront (Frontend only)
├── admin-portal/        # [PHASE 2 - FUTURE] Completely separate Admin Dashboard (Frontend only)
└── backend/             # [PHASE 3 - FUTURE] Completely separate API, Auth, Payments & Private Storage
```

### Mandatory Separation Boundaries
1. **Never mix User Store and Admin Portal code:** `user-store/` must NEVER contain admin routes (`/admin`), admin components, admin mock credentials, or internal management logic. `admin-portal/` will live in its own directory with its own `package.json`.
2. **Frontend-Only Right Now:** Focus exclusively on `user-store/` frontend first. Do NOT set up databases, ORM schemas, server payment SDK secrets, or storage buckets inside `user-store/`.
3. **Backend-Ready Adapter Pattern:** All data fetching, cart/checkout simulation, and library downloads inside `user-store/` must go through clean service functions in `user-store/src/services/` using typed interfaces (`src/types/`). Mock data lives in `user-store/src/data/`. When `backend/` is built later, only `src/services/` implementations will change.
4. **Zero Coupling to `ai_context/`:** Never reference or import anything from `ai_context/` inside `user-store/`, `admin-portal/`, or `backend/`. Deleting `ai_context/` must leave every application 100% functional.

---

## 2. Recommended Tech Stack (`user-store/`)

- **Framework:** Next.js (App Router) with React & TypeScript (`strict: true`)
- **Styling:** Tailwind CSS with custom CSS variables for Warm Dark (default) and Warm Light themes
- **Icons:** `lucide-react`
- **Fonts (`next/font/google`):**
  - Display / Editorial Headings: `Newsreader` or `Instrument Serif` (serif, matching `reference_images`)
  - Body / UI: `Plus Jakarta Sans` or `Inter`
  - Technical Pills / File Names / Codes: `JetBrains Mono`
- **Validation:** `zod` (for form inputs like checkout email, search filters, contact form)
- **State Persistence (Frontend Phase):** React Context + `localStorage` for Cart, Wishlist, Currency preference (`USD` / `INR`), Theme (`dark` / `light`), Recently Viewed, and Simulated Purchased Library.

---

## 3. Brand Identity (Placeholder — Easy to Rename)

Keep all brand strings centralized in `user-store/src/config/brand.ts` so renaming takes one edit:

- **Brand Name:** `KromaVault` (lowercase wordmark `kromavault` in header/footer watermark, matching reference style)
- **Tagline:** *"Curated digital assets built to ship faster."*
- **Domain Placeholder:** `kromavault.store`
- **Support Email:** `support@kromavault.store`
- **Positioning:** Safe, verified, instant-download digital products (Digital Avatars, Graphics, UI Kits, AI & Automation Packs) with clear commercial licensing.

---

## 4. Multi-Currency & Global Market Rules (Razorpay)

- **Payment Gateway (Launch):** **Razorpay** (supporting domestic India UPI/RuPay/Netbanking AND International Cards across global currencies).
- **Supported Currencies:** `INR (₹)`, `USD ($)`, `EUR (€)`, `GBP (£)`, `AED (د.إ)`, `SGD (S$)`, `AUD (A$)`, `CAD (C$)`, `CNY (¥)`, `JPY (¥)` configured in `src/config/currency.ts`.
- **UI Selector:** Frosted global currency dropdown in the Navbar, Express Buy modal, and Checkout so buyers anywhere in the world can pay in a Razorpay-supported currency.
- **Pricing Integrity Rule:**
  - Products store explicit base prices (`usd`, `inr`) and derive clean integer equivalents for other Razorpay-supported currencies via `convertBaseAmount` and `Intl.NumberFormat` in `src/lib/formatPrice.ts`.

---

## 5. Naming & Code Quality Conventions

- **Human-Readable File & Folder Names:** Anyone opening `user-store/src/` must immediately understand every folder and file without guessing abbreviations.
  - Good: `ProductCard.tsx`, `BundleShowcaseCard.tsx`, `FloatingBottomDock.tsx`, `CurrencySwitcher.tsx`
  - Avoid: `PCard.tsx`, `Item2.tsx`, `Helpers.ts`
- **Component Modularity:** Keep components small and single-purpose. Shared UI primitives (`Badge`, `PillButton`, `Accordion`, `GlassCard`) go in `src/components/ui/`.
- **Security Hygiene (Even in Frontend):**
  - Never hardcode API keys or secrets.
  - Never expose raw unvalidated `dangerouslySetInnerHTML`.
  - Design checkout & library UI around **token-based / signed-download concepts** (e.g., showing "Verified License Key" and "Instant Secure Download" states) so the UI mirrors real-world secure delivery.
- **Keep Progress Tracked:** Whenever you complete a milestone or add/change major features, update [`milestone-checklist.md`](./milestone-checklist.md) with short, clear bullet points.
