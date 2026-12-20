/**
 * ============================================================================
 * FILE: src/app/legal/terms/page.tsx
 * PURPOSE: Renders the store's Terms of Service page (`/legal/terms`) covering
 *          digital delivery, refunds, and license integrity via LegalPageTemplate.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating refund rules, acceptable-use terms, or effective date copy
 *
 * DO NOT MODIFY HERE FOR:
 * - Shared legal page layout or header/footer — edit src/components/layout/LegalPageTemplate.tsx
 * - Store brand name string — edit src/config/brand.ts
 * ============================================================================
 */
import { LegalPageTemplate } from "@/components/layout/LegalPageTemplate";
import { BRAND_CONFIG } from "@/config/brand";

export default function TermsPage() {
  return (
    // [CONFIG]: Customize terms of service clauses and last-updated date below
    <LegalPageTemplate
      eyebrow="LEGAL"
      title="Terms of Service"
      updatedAt="DEC 2026"
      sections={[
        {
          heading: "Digital Delivery & Refunds",
          body: [
            `All products sold on ${BRAND_CONFIG.name} are instant-download digital goods. Because digital archives cannot be returned once unlocked, purchases are final except in cases of verified corrupted files or billing errors.`,
          ],
        },
        {
          heading: "Account & License Integrity",
          body: [
            "License keys are issued per buyer or studio entity. Sharing private download links or redistributing source archives violates these terms and may result in license revocation.",
          ],
        },
      ]}
    />
  );
}
