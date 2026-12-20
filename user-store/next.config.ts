/**
 * ============================================================================
 * FILE: next.config.ts
 * PURPOSE: Configures Next.js runtime, caching, and Turbopack build behavior
 *          for the KromaVault user storefront.
 *
 * MODIFY THIS FILE WHEN:
 * - Enabling or tuning Next.js compiler/caching flags (e.g., cacheComponents)
 * - Adding Next.js image remotePatterns, redirects, headers, or bundler rules
 *
 * DO NOT MODIFY HERE FOR:
 * - Storefront branding, currency, or pricing (see src/config/brand.ts, src/config/currency.ts)
 * - Tailwind theme tokens or global CSS styles (see src/app/globals.css)
 * ============================================================================
 */
import type { NextConfig } from "next";

// [CONFIG]: Isolated auth/API backend origin proxied via Next.js same-origin rewrites
const rawBackendUrl = (process.env.BACKEND_URL ?? "").trim().replace(/\/+$/, "");
const BACKEND_URL = rawBackendUrl
  ? /^https?:\/\//.test(rawBackendUrl)
    ? rawBackendUrl
    : `https://${rawBackendUrl}`
  : "http://127.0.0.1:4000";

const nextConfig: NextConfig = {
  /* config options here */
  // [CONFIG]: Enables Next.js Component Caching ("use cache") across server components
  cacheComponents: true,
  // [CONFIG]: Enables partial prefetching for faster client-side route transitions
  partialPrefetching: true,
  experimental: {
    // [CONFIG]: Runs Turbopack loaders/plugins inside worker threads for build stability
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  turbopack: {
    rules: {
      // [CONFIG]: Routes CSS imports through Tailwind v4's Turbopack loader
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/auth/:path*",
        destination: `${BACKEND_URL}/auth/:path*`,
      },
      {
        source: "/api/account/:path*",
        destination: `${BACKEND_URL}/account/:path*`,
      },
      {
        source: "/api/payments/:path*",
        destination: `${BACKEND_URL}/payments/:path*`,
      },
      {
        source: "/api/downloads/:path*",
        destination: `${BACKEND_URL}/downloads/:path*`,
      },
      {
        source: "/api/catalog/:path*",
        destination: `${BACKEND_URL}/catalog/:path*`,
      },
      {
        source: "/api/newsletter/:path*",
        destination: `${BACKEND_URL}/newsletter/:path*`,
      },
    ];
  },
  // [CONFIG]: Baseline clickjacking, MIME-sniffing, and referrer security headers for storefront pages
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
