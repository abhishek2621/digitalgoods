/**
 * ============================================================================
 * FILE: src/app/layout.tsx
 * PURPOSE: Next.js App Router root layout configuring Google Fonts, SEO
 *          metadata, mobile viewport rules, and global StoreProviders wrapper.
 *
 * MODIFY THIS FILE WHEN:
 * - Swapping Google Fonts families or font CSS variable bindings
 * - Updating root SEO metadata, viewport settings, or HTML/body root classes
 *
 * DO NOT MODIFY HERE FOR:
 * - Brand name, tagline, or description strings — edit src/config/brand.ts
 * - Global CSS variables and utility animations — edit src/app/globals.css
 * ============================================================================
 */
import type { Metadata, Viewport } from "next";
import {
  JetBrains_Mono,
  Newsreader,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { BRAND_CONFIG } from "@/config/brand";
import { StoreProviders } from "@/context/StoreProviders";
import "./globals.css";

// [CONFIG]: Google Font definitions bound to CSS variables used in globals.css
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

// [CONFIG]: Root SEO title, metadataBase, OpenGraph & Twitter cards derived from BRAND_CONFIG
export const metadata: Metadata = {
  metadataBase: new URL(`https://${BRAND_CONFIG.domain}`),
  title: {
    default: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    template: `%s · ${BRAND_CONFIG.name}`,
  },
  description: BRAND_CONFIG.description,
  keywords: [
    "digital products",
    "3D avatars",
    "UI kits",
    "creator graphics",
    "AI prompt systems",
    BRAND_CONFIG.name,
  ],
  openGraph: {
    type: "website",
    siteName: BRAND_CONFIG.name,
    title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    description: BRAND_CONFIG.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    description: BRAND_CONFIG.description,
  },
};

// [CONFIG]: Mobile responsive viewport & safe-area-inset configuration
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-text-primary">
        <StoreProviders>{children}</StoreProviders>
      </body>
    </html>
  );
}
