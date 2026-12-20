/**
 * ============================================================================
 * FILE: src/app/legal/license/page.tsx
 * PURPOSE: Renders the store's licensing tiers page (`/legal/license`) covering
 *          Personal and Commercial usage rights via LegalPageTemplate.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating license tier permissions, restrictions, or effective date copy
 *
 * DO NOT MODIFY HERE FOR:
 * - Shared legal page layout, typography, or navbar/footer — edit src/components/layout/LegalPageTemplate.tsx
 * - Store brand name string — edit src/config/brand.ts
 * ============================================================================
 */
import { LegalPageTemplate } from "@/components/layout/LegalPageTemplate";
import { BRAND_CONFIG } from "@/config/brand";

export default function LicensePage() {
  return (
    // [CONFIG]: Customize license tier rights, update date, and section copy below
    <LegalPageTemplate
      eyebrow="LICENSING"
      title="Personal & Commercial Rights"
      updatedAt="DEC 2026"
      sections={[
        {
          heading: "Personal License",
          body: [
            `Grants a single buyer non-exclusive rights to use ${BRAND_CONFIG.name} digital avatars, graphics, or UI kits for personal portfolios, non-monetized social accounts, and learning projects.`,
          ],
        },
        {
          heading: "Commercial License",
          body: [
            "Unlocks usage across monetized YouTube channels, Twitch streams, paid client projects, commercial websites, and SaaS applications with unlimited end-user views.",
          ],
        },
        {
          heading: "Usage Restrictions",
          body: [
            "Under both Personal and Commercial tiers, raw source files (.zip, .blend, .vrm, .fig) may never be resold, repackaged, shared publicly, or distributed on competing asset marketplaces.",
          ],
        },
      ]}
    />
  );
}
