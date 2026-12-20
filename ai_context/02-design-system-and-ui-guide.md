# 02 — Design System & UI Guide (Mapped from `reference_images/`)

All visual styling, spacing, typography, and layout hierarchy are adapted directly from [`../reference_images/`](../reference_images/). The aesthetic is **Warm Editorial Dark** — calm, refined, high-contrast, and designed to make digital artwork and UI previews stand out like gallery pieces.

---

## 1. Color Palette & Surface Tokens

### Warm Dark Theme (Default)
- **Page Background (`--bg-canvas`):** `#191918` (deep warm charcoal, never harsh pure `#000000`)
- **Surface Elevated / Cards (`--bg-surface`):** `#22211F`
- **Surface Hover / Interactive (`--bg-surface-hover`):** `#2B2A27`
- **Glassmorphic Overlay (`--bg-glass`):** `rgba(34, 33, 31, 0.72)` with `backdrop-filter: blur(16px)`
- **Hairline Borders (`--border-subtle`):** `rgba(255, 255, 255, 0.08)`
- **Stronger Hover Border (`--border-hover`):** `rgba(255, 255, 255, 0.18)`
- **Primary Text (`--text-primary`):** `#F4F2ED` (warm ivory)
- **Secondary Text (`--text-secondary`):** `#A8A298` (warm muted stone)
- **Muted / Meta Text (`--text-muted`):** `#757068`
- **Accent / Trust Highlight:** Soft warm amber/gold `#E6C27A` or subtle ivory pill CTA (`#F4F2ED` bg with `#191918` text) + emerald `#4ADE80` only for subtle `"Verified / Secure"` indicators.

### Warm Light Theme (Toggleable)
- **Page Background:** `#F7F5F0`
- **Surface Cards:** `#FFFFFF` / `#EFECE6`
- **Borders:** `rgba(25, 25, 24, 0.10)`
- **Primary Text:** `#191918`
- **Secondary Text:** `#5E5A52`

---

## 2. Typography System

1. **Editorial Serif (`--font-serif`):** `Newsreader` or `Instrument Serif`
   - Used for: Product Detail Page main `<h1>`, Hero headlines, `"30 Second Summary"`, Section headers on product pages, and Accordion step titles.
   - Style: Crisp, slightly tight tracking (`-0.02em`), generous line-height (`1.15`).
2. **Geometric Sans (`--font-sans`):** `Plus Jakarta Sans` or `Inter`
   - Used for: Navbar, category filter pills, card titles, body paragraphs, buttons, spec labels.
3. **Monospace (`--font-mono`):** `JetBrains Mono`
   - Used for: Inline file pills (`.blend`, `avatar-rig-v2.zip`), license badge codes, step numbers (`01`, `02`), price/spec micro-tags.

---

## 3. Signature Page Layouts & Components

### A. Top Header (`Homepage` & `Catalog`)
- Full-width clean bar (`h-16`) with:
  - Left: Minimal geometric orb/spiral SVG logo + lowercase `kromavault` wordmark.
  - Center: Pill-shaped search bar (`Search avatars, UI kits, graphics...`, `rounded-full`, subtle dark border).
  - Right: Secondary helper pill (`Bundle & Save` or `How Licensing Works`), Currency pill (`USD $` / `INR ₹`), Theme toggle icon, and `Login` / `Cart (n)` pill.
- Directly below: Horizontal scrollable **Category Filter Pills** (`ALL`, `BUNDLES`, `AVATARS`, `GRAPHICS`, `UI KITS`, `AI & PROMPTS`, `BESTSELLERS`, `FREEBIES`). Active pill has filled warm surface (`#3A3834` / `#F4F2ED`).

### B. Hero Showcase Card (`Homepage`)
- Rounded (`rounded-2xl`), atmospheric full-bleed artwork background with smooth left-side dark gradient scrim.
- Top-left pill tag: `FEATURED DROP` / `PRODUCT OF THE DAY`.
- Bold headline + creator/brand attribution + metadata pills (`Commercial Ready`, `48 Assets`, `$29`).
- Right side inside hero: **Translucent Glass Activity Card (`LIVE DROPS / TRENDING`)** showing subtle recent activity items (e.g., *"3D Cyber Avatar Pack · Downloaded 4m ago"*).

### C. Recently Viewed Strip
- Compact horizontal row of small thumbnail + title + price cards for items the user recently opened.

### D. Bundle Showcase Cards (Roadmap Layout)
- Wide rounded card (`rounded-2xl`, split 35% left / 65% right on desktop):
  - **Left:** Artwork visual with top pill (`6 packs · 180 assets`), bold white title (`AI Creator Studio Bundle`), and dark pill button `Open Bundle →`.
  - **Right:** Clean numbered vertical list (`01`, `02`, `03`...) of included digital products with subtle dividers and format/item counts (`42 files`).

### E. 3-Column Product Cards
- Vertical rounded card (`rounded-2xl`, warm subtle surface tint):
  - Framed preview container (`rounded-xl`, inner atmospheric backdrop + crisp product preview).
  - Top-left overlay pill: Category/format tag (e.g., `3D / VRM`, `Figma`, `Commercial`).
  - Top-right overlay icon button: Circular Wishlist Heart toggle (`♡`).
  - Bottom-right overlay pill: Price badge (`$29` or `₹2,499`) + file/asset badge.
  - Below preview: Creator mini-avatar, bold Product Title, short subtitle, and subtle stats (`120+ buyers · Dec 2026`).

### F. Product Detail Page (`/products/[slug]`)
- **Top Bar:** Back arrow (`←`), thin horizontal reading/scroll progress bar, and right `Cart` / `Login` pill.
- **2-Column Layout (`max-w-6xl`):**
  - **Left/Main Editorial Column (`~68%`):**
    1. Top category pill (`Digital Avatars · Verified Asset`)
    2. Large **Editorial Serif** `<h1>` title + concise subtitle
    3. Creator chip + buyer count + Wishlist & Share circular icon buttons
    4. **2x3 Spec Grid** with small outline icons: `LICENSE`, `FILES`, `UPDATED`, `PRICE`, `COMPATIBILITY`, `DELIVERY`
    5. **`30 Second Summary`** section (serif heading + scannable 2 short paragraphs)
    6. **`What's Inside` Preview & Visual File-Structure Card** (dark interactive diagram / file-tree card showing folders, formats, and deliverables — styled like the clean dark workflow diagram in `reference_images/digital_product_page/`)
    7. **Media Preview / Video Demo Card** + **Compatibility & Requirements Callout Card**
    8. **Expandable Step-Style Accordions** (`01 · Included Files & Formats`, `02 · License & Commercial Rights`, `03 · Quick Setup Guide`, `04 · Changelog & FAQs`) with inline monospace filename pills and clean checklists.
  - **Right Sticky Rail (`~32%`, desktop):**
    1. **Purchase & License Box:** Personal vs. Commercial license toggle, live formatted price (`$29` / `₹2,499`), `Buy Now — Instant Download` primary button, `Add to Cart` secondary button, and trust micro-badges (*"Instant Zip · Secure Checkout · Commercial License"*).
    2. **Section Jump-Links Outline:** Clean vertical list matching the right-hand step list in `reference_images/digital_product_page/`.

### G. Signature Floating Bottom Glass Dock
- Fixed bottom-center pill (`rounded-full`, frosted glass, subtle shadow, `z-40`):
  - **On Storefront Pages:** `[Logo Icon] | [Quick Search] | [Currency / Theme] | [Cart / Login]`
  - **On Product Detail Page:** `[Logo Icon] | [Preview / FAQ] | [Buy Now — $29]`

### H. Editorial Footer
- Clean 3-column link directory (`Store`, `Creators & Support`, `Legal`)
- Oversized subtle background brand wordmark (`kromavault`) spanning full container width (`opacity ~0.05`)
- Bottom copyright bar + social icons.
