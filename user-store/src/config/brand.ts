/**
 * ============================================================================
 * FILE: src/config/brand.ts
 * PURPOSE: Centralizes storefront brand identity, domain metadata, support
 *          contact info, and social profile URLs.
 *
 * MODIFY THIS FILE WHEN:
 * - Rebranding the store name, wordmark, tagline, or SEO description
 * - Updating the production domain, support email, or social media links
 *
 * DO NOT MODIFY HERE FOR:
 * - Supported currencies or FX rates (see src/config/currency.ts)
 * - Product catalog items or creator profiles (see src/data/mockProducts.ts)
 * ============================================================================
 */
// [CONFIG]: Master brand constants consumed across layout, metadata, navbar, and footer
export const BRAND_CONFIG = {
  // [CONFIG]: Display name, lowercase wordmark, and hero/SEO copy
  name: "DigitalGoods",
  wordmark: "digitalgoods",
  tagline: "Curated digital assets built to ship faster.",
  description:
    "A safe, verified digital products marketplace for 3D avatars, creator graphics, UI kits, and AI prompt systems with instant secure downloads.",
  // [CONFIG]: Primary storefront domain and customer support email address
  domain: "digitalgoods.space",
  supportEmail: "support@digitalgoods.space",
  // [CONFIG]: External community/social URLs rendered in storefront navigation and footer
  socialLinks: {
    x: "https://x.com/digitalgoods",
    instagram: "https://instagram.com/digitalgoods",
    youtube: "https://youtube.com/@digitalgoods",
    discord: "https://discord.gg/digitalgoods",
  },
} as const;
