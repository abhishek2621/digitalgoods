/**
 * ============================================================================
 * FILE: src/data/mockBundles.ts
 * PURPOSE: Static dataset for curated multi-product bundles and their savings
 *          metadata shown in the catalog and bundle detail views.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding, removing, or editing bundle offerings, bundle pricing, or included items
 *
 * DO NOT MODIFY HERE FOR:
 * - Individual product definitions (see src/data/mockProducts.ts)
 * - Bundle sort popularity weight or filtering (see src/lib/searchFilter.ts)
 * ============================================================================
 */
import type { Bundle } from "@/types/store";

// [CONFIG]: Bundle catalog schema — `includedItems` should reference valid productIds/slugs from mockProducts.ts
export const MOCK_BUNDLES: Bundle[] = [
  {
    id: "bundle-avatar-studio",
    slug: "ai-creator-avatar-studio-bundle",
    title: "AI Creator Avatar Studio",
    subtitle:
      "Everything you need to launch a 3D/AI creator persona, stream avatars, and consistent visual identity.",
    coverImageUrl: "/images/bundles/avatar-studio.svg",
    totalAssetsLabel: "4 packs · 200+ assets",
    savingsBadge: "Save 42%",
    // [CONFIG]: Bundle base Personal pricing (USD/INR) and license multipliers
    pricing: {
      usd: 74,
      inr: 6299,
      commercialMultiplier: 1.8,
      compareAtUsd: 124,
      compareAtInr: 10496,
    },
    includedItems: [
      {
        orderNumber: "01",
        productId: "prod-aether-vrm",
        productSlug: "aether-cyber-vrm-avatar-studio",
        title: "Aether Cyber VRM Avatar Studio",
        metaLabel: "48 files · VRM + Blend",
      },
      {
        orderNumber: "02",
        productId: "prod-ai-persona-kit",
        productSlug: "studio-ai-influencer-persona-kit",
        title: "Studio AI Influencer Persona Kit",
        metaLabel: "120 sheets · PNG + JSON",
      },
      {
        orderNumber: "03",
        productId: "prod-kuro-cyber-rig",
        productSlug: "kuro-stylized-3d-character-rig",
        title: "Kuro Stylized 3D Character Rig",
        metaLabel: "32 files · Blend + GLB",
      },
      {
        orderNumber: "04",
        productId: "prod-prompt-character-engine",
        productSlug: "consistent-ai-character-prompt-engine",
        title: "Consistent AI Character Prompt Engine",
        metaLabel: "85 modules · MD + JSON",
      },
    ],
  },
  {
    id: "bundle-brand-motion",
    slug: "brand-and-motion-pro-bundle",
    title: "Brand & Motion Pro Bundle",
    subtitle:
      "High-contrast 3D glass icons, creator thumbnail systems, and 4K film grain overlays in one vault.",
    coverImageUrl: "/images/bundles/brand-motion.svg",
    totalAssetsLabel: "3 packs · 245 assets",
    savingsBadge: "Save 35%",
    pricing: {
      usd: 39,
      inr: 3299,
      commercialMultiplier: 1.8,
      compareAtUsd: 58,
      compareAtInr: 4897,
    },
    includedItems: [
      {
        orderNumber: "01",
        productId: "prod-obsidian-icons",
        productSlug: "obsidian-3d-glass-icon-pack",
        title: "Obsidian 3D Glass Icon Pack",
        metaLabel: "120 icons · PNG + Figma",
      },
      {
        orderNumber: "02",
        productId: "prod-creator-brand-os",
        productSlug: "creator-brand-and-thumbnail-os",
        title: "Creator Brand & Thumbnail OS",
        metaLabel: "60 templates · Canva + Fig",
      },
      {
        orderNumber: "03",
        productId: "prod-noir-grain-overlays",
        productSlug: "noir-film-grain-and-gradient-overlays",
        title: "Noir Film Grain & Gradient Overlays",
        metaLabel: "65 assets · 4K + LUTs",
      },
    ],
  },
  {
    id: "bundle-indie-launch",
    slug: "full-stack-indie-maker-bundle",
    title: "Indie Maker Launch Vault",
    subtitle:
      "Ship a digital store, SaaS dashboard, portfolio site, and Notion operating system in one weekend.",
    coverImageUrl: "/images/bundles/indie-saas.svg",
    totalAssetsLabel: "4 packs · 96 screens",
    savingsBadge: "Save 38%",
    pricing: {
      usd: 99,
      inr: 8499,
      commercialMultiplier: 1.8,
      compareAtUsd: 162,
      compareAtInr: 13696,
    },
    includedItems: [
      {
        orderNumber: "01",
        productId: "prod-editorial-store-kit",
        productSlug: "kroma-editorial-storefront-ui-kit",
        title: "Kroma Editorial Storefront UI Kit",
        metaLabel: "48 screens · Figma + Next",
      },
      {
        orderNumber: "02",
        productId: "prod-bento-saas-next",
        productSlug: "bento-saas-dashboard-nextjs-kit",
        title: "Bento SaaS Dashboard Next.js Kit",
        metaLabel: "36 blocks · TSX + Tailwind",
      },
      {
        orderNumber: "03",
        productId: "prod-framer-studio-folio",
        productSlug: "framer-studio-portfolio-system",
        title: "Framer Studio Portfolio System",
        metaLabel: "14 pages · Framer Remix",
      },
      {
        orderNumber: "04",
        productId: "prod-notion-creator-vault",
        productSlug: "notion-solopreneur-digital-store-os",
        title: "Notion Solopreneur Digital Store OS",
        metaLabel: "12 databases · Notion OS",
      },
    ],
  },
];
