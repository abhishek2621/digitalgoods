# 01 — Product Catalog & High-Earning Strategy

**Goal:** Sell high-demand, high-margin digital assets on a safe, trustworthy storefront (`user-store`) targeting global creators, developers, agencies, and indie makers.

---

## 1. High-Demand Product Categories

Organize the store around 5 core categories (mapped to the top horizontal filter pills):

| Filter Pill | Category Slug | Example Products | Typical Price Range |
| :--- | :--- | :--- | :--- |
| `AVATARS` | `digital-avatars` | 3D VRM VTuber Avatars, AI Persona Reference Packs, Stylized 3D Character Rigs, Pro Creator Portrait Packs | `$24 – $79` / `₹1,999 – ₹6,499` |
| `GRAPHICS` | `graphics-kits` | 3D Glass Icon Packs, Creator Brand Kits, YouTube/Reels Motion Overlays, Grain & Gradient Textures, Thumbnails | `$15 – $49` / `₹1,299 – ₹3,999` |
| `UI KITS` | `ui-templates` | SaaS & Storefront Figma UI Kits, Next.js/Tailwind Landing Kits, Framer Portfolio Templates | `$29 – $129` / `₹2,499 – ₹9,999` |
| `AI & PROMPTS` | `ai-systems` | Consistent Character Prompt Systems, ComfyUI Workflows, Notion Creator OS, Automation Blueprints | `$19 – $59` / `₹1,499 – ₹4,999` |
| `BUNDLES` | `bundles` | Curated Multi-Pack Bundles (e.g., *Creator Launch Bundle*, *3D Avatar Studio Bundle*) | `$69 – $199` / `₹5,999 – ₹15,999` |

Additional discovery pills (matching reference layout): `ALL`, `BESTSELLERS`, `COMMERCIAL`, `FREEBIES` (lead-magnet free sample pack to build trust & email list).

---

## 2. Licensing Tiers (Safe & High-Earning)

Every paid product supports clear, transparent licensing (selectable on the Product Detail page):

1. **Personal License (`1x` base price):**
   - For personal projects, portfolio, social profiles, non-monetized content.
2. **Commercial License (`~1.8x–2x` base price):**
   - For client work, monetized YouTube/social channels, commercial apps, unlimited revenue projects (no reselling raw source files as-is).
3. **Studio / Extended License (`~3x` base price, optional per product):**
   - Multi-seat team access + high-reach commercial campaigns.

---

## 3. Product Card & Detail Metadata Schema

Every product item in the catalog must support rich, structured metadata so the UI stays crisp and credible:

- `id`, `slug`, `title`, `tagline` (1-line summary)
- `category` (`digital-avatars` | `graphics-kits` | `ui-templates` | `ai-systems`)
- `badge` (e.g., `"3D / VRM"`, `"Bestseller"`, `"New Drop"`, `"Free Sample"`)
- `creator` (`name`, `avatarUrl`, `verified: boolean`)
- `pricing`: `{ usd: number, inr: number, commercialMultiplier: number, compareAtUsd?: number, compareAtInr?: number }`
- `specs` (drives the 2x3 Spec Grid on the Product Detail page):
  - `licenseSummary` (e.g., `"Personal & Commercial"`)
  - `fileFormats` (e.g., `[".VRM", ".BLEND", ".PNG", ".PSD"]`)
  - `fileCountAndSize` (e.g., `"48 Files · 1.2 GB"`)
  - `updatedAt` (e.g., `"Dec 2026"`)
  - `compatibility` (e.g., `"Blender, Unity, Figma, Canva"`)
  - `deliveryMethod` (e.g., `"Instant Secure Zip"`)
- `stats`: `{ buyersCount: number, rating: number, reviewsCount: number }`
- `summary30Sec`: Short 2–3 sentence pitch
- `whatsIncluded`: Bullet list of deliverables + visual architecture/file-tree preview items
- `sections`: Expandable step-like breakdown (`01 · Included Files & Folders`, `02 · License & Usage Rights`, `03 · Quick Setup Guide`, `04 · Changelog & Support`)
- `previewMedia`: `{ thumbnailUrl, galleryUrls[], demoVideoUrl? }`

---

## 4. Curated Bundles (Roadmap-Style Upsell Cards)

Inspired directly by the **Roadmap cards** in `reference_images/homepage/`, bundles group 4–8 related products together:
- Left side: Atmospheric cover card with pill (`"6 packs · 180+ assets"`), bold title (e.g., **`AI Creator Avatar Studio`**), and **`Open Bundle →`** CTA.
- Right side: Numbered checklist of included products (`01 ...`, `02 ...`) showing individual format/file counts and combined savings (e.g., `"Save 40%"`).
