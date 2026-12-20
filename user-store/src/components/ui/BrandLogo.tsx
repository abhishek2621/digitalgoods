/**
 * ============================================================================
 * FILE: src/components/ui/BrandLogo.tsx
 * PURPOSE: Reusable inline SVG mark for the KromaVault brand emblem, scaled
 *          via `className` and styled via `currentColor`.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating the KromaVault geometric SVG logo paths or default dimensions
 *
 * DO NOT MODIFY HERE FOR:
 * - Brand name, wordmark text, or tagline copy (see src/config/brand.ts)
 * - Social platform SVG icons (see src/components/ui/SocialIcons.tsx)
 * ============================================================================
 */

import { cn } from "@/lib/cn";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-6 w-6 shrink-0", className)}
    >
      <circle
        cx="16"
        cy="16"
        r="13.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
      <path
        d="M16 2.5C19.5 7.5 19.5 24.5 16 29.5M4.5 9.5C11 12.5 21 12.5 27.5 9.5M4.5 22.5C11 19.5 21 19.5 27.5 22.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeOpacity="0.6"
      />
      <circle cx="16" cy="16" r="3" fill="currentColor" />
    </svg>
  );
}
