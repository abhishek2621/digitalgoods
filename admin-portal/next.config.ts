import type { NextConfig } from "next";

const rawBackendUrl = (process.env.BACKEND_URL ?? "").trim().replace(/\/+$/, "");
const BACKEND_URL = rawBackendUrl
  ? /^https?:\/\//.test(rawBackendUrl)
    ? rawBackendUrl
    : `https://${rawBackendUrl}`
  : "http://127.0.0.1:4000";

const nextConfig: NextConfig = {
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  turbopack: {
    rules: {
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
        source: "/api/admin/:path*",
        destination: `${BACKEND_URL}/admin/:path*`,
      },
      {
        source: "/api/catalog/:path*",
        destination: `${BACKEND_URL}/catalog/:path*`,
      },
      {
        source: "/api/downloads/:path*",
        destination: `${BACKEND_URL}/downloads/:path*`,
      },
    ];
  },
};

export default nextConfig;
