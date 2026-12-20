/**
 * ============================================================================
 * FILE: src/app/legal/privacy/page.tsx
 * PURPOSE: Renders the store's Privacy Policy page (`/legal/privacy`) detailing
 *          data collection and payment/storage security via LegalPageTemplate.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating privacy policy disclosures, processor names, or effective date copy
 *
 * DO NOT MODIFY HERE FOR:
 * - Shared legal page layout or header/footer — edit src/components/layout/LegalPageTemplate.tsx
 * - Store brand name string — edit src/config/brand.ts
 * ============================================================================
 */
import { LegalPageTemplate } from "@/components/layout/LegalPageTemplate";
import { BRAND_CONFIG } from "@/config/brand";

export default function PrivacyPage() {
  return (
    // [CONFIG]: Customize privacy policy sections and last-updated date below
    <LegalPageTemplate
      eyebrow="LEGAL"
      title="Privacy Policy"
      updatedAt="DEC 2026"
      sections={[
        {
          heading: "Data We Collect",
          body: [
            `${BRAND_CONFIG.name} collects only the minimum buyer information required to deliver digital downloads, issue verified license keys, and send purchase receipts.`,
          ],
        },
        {
          heading: "Payment & Storage Security",
          body: [
            "Payment credentials are handled directly by certified payment processors (Stripe / Razorpay). Digital asset archives are served exclusively via short-lived signed URLs.",
          ],
        },
      ]}
    />
  );
}
