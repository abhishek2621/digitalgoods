/**
 * ============================================================================
 * FILE: src/components/product-detail/WhatsInsideCard.tsx
 * PURPOSE: Renders the dark visual package architecture diagram card inside
 *          the "What's Inside" editorial section, illustrating the flow from
 *          verified license key to `product.fileTree` archive contents and zip.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the 3-step package flow diagram layout, terminal header, or dark theme
 * - Adjusting how `product.fileTree` folders and file previews are displayed
 *
 * DO NOT MODIFY HERE FOR:
 * - Bullet list of included items or `#whats-inside` heading — see ProductDetailClient.tsx
 * - Expandable section-by-section checklists — see ProductAccordion.tsx
 * ============================================================================
 */
import { ArrowRight, FolderOpen, LockKeyhole, PackageCheck } from "lucide-react";
import type { Product } from "@/types/store";

export function WhatsInsideCard({ product }: { product: Product }) {
  return (
    <div className="editorial-card rounded-2xl p-5 sm:p-6 bg-[#141413] text-[#F4F2ED] space-y-5">
      <div className="flex items-center justify-between text-[11px] font-mono text-[#9A9488]">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2">vault-package-map</span>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px]">
          {(product.specs?.fileFormats ?? ["ZIP"]).join(" · ")}
        </span>
      </div>

      {/* Visual Architecture Flow (matching dark diagram card in reference) */}
      {/* [CONFIG]: Built-in 3-stage package map driven by product.fileTree and product.specs */}
      <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
        <div className="md:col-span-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center space-y-2">
          <LockKeyhole className="mx-auto h-6 w-6 text-accent-warm" />
          <p className="text-xs font-medium">Verified Order</p>
          <p className="font-mono text-[10px] text-[#9A9488]">
            Signed License Key
          </p>
        </div>

        <div className="hidden md:flex md:col-span-1 justify-center text-[#757068]">
          <ArrowRight className="h-4 w-4" />
        </div>

        <div className="md:col-span-4 rounded-xl border border-accent-warm/30 bg-accent-warm/[0.06] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-accent-warm">
            <FolderOpen className="h-4 w-4" />
            <span>Archive Contents</span>
          </div>
          <div className="space-y-1.5">
            {(product.fileTree ?? []).map((node, idx) => (
              <div key={`${node.folder}-${idx}`} className="text-[11px] font-mono">
                <p className="text-[#F4F2ED]">{node.folder}</p>
                <p className="text-[#9A9488] truncate pl-2">
                  {(node.files ?? []).join(", ")}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden md:flex md:col-span-1 justify-center text-[#757068]">
          <ArrowRight className="h-4 w-4" />
        </div>

        <div className="md:col-span-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center space-y-2">
          <PackageCheck className="mx-auto h-6 w-6 text-[var(--accent-verified)]" />
          <p className="text-xs font-medium">Instant Zip</p>
          <p className="font-mono text-[10px] text-[#9A9488]">
            {product.specs.fileCountAndSize}
          </p>
        </div>
      </div>
    </div>
  );
}
