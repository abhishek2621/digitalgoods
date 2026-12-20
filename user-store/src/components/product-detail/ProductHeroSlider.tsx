/**
 * ============================================================================
 * FILE: src/components/product-detail/ProductHeroSlider.tsx
 * PURPOSE: Interactive 16:9 hero preview carousel for product gallery images.
 *          Supports click-to-inspect lightbox launching, frosted prev/next
 *          controls, dot indicators, keyboard arrow navigation, and touch swipe.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting hero carousel aspect ratio, fallback image, or slide transition timing
 * - Updating touch swipe sensitivity or keyboard navigation inside the inline slider
 *
 * DO NOT MODIFY HERE FOR:
 * - Full-screen lightbox modal layout, Escape dismissal, or slide counter — see QuickPreviewModal.tsx
 * - Managing modal open state or selected starting slide index — see ProductDetailClient.tsx
 * ============================================================================
 */
"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

interface ProductHeroSliderProps {
  title: string;
  images: string[];
  fileFormats: string[];
  onInspectPreview: (activeIndex: number) => void;
}

export function ProductHeroSlider({
  title,
  images,
  fileFormats,
  onInspectPreview,
}: ProductHeroSliderProps) {
  // [CONFIG]: Fallback preview image when product.previewMedia.galleryUrls is empty
  const safeImages = images.length > 0 ? images : ["/images/hero/featured-drop.svg"];
  const hasMultiple = safeImages.length > 1;

  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
  };

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    // [CONFIG]: Minimum horizontal touch swipe distance (40px) to trigger slide change
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goPrev();
    else goNext();
  };

  return (
    <div
      onClick={() => onInspectPreview(activeIndex)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        // [CONFIG]: Keyboard navigation — Enter/Space opens lightbox; ArrowLeft/ArrowRight cycles slides
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onInspectPreview(activeIndex);
        } else if (hasMultiple && e.key === "ArrowLeft") {
          goPrev();
        } else if (hasMultiple && e.key === "ArrowRight") {
          goNext();
        }
      }}
      aria-label={`${title} preview slider`}
      className="editorial-card editorial-card-interactive group relative aspect-[16/9] w-full overflow-hidden rounded-2xl sm:rounded-3xl bg-surface cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-accent-warm/40"
    >
      {/* Sliding Track */}
      <div
        className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {safeImages.map((src, idx) => (
          <div
            key={`${src}-${idx}`}
            className="skeleton-shimmer relative h-full w-full shrink-0"
          >
            <Image
              src={src}
              alt={`${title} preview ${idx + 1}`}
              fill
              sizes="(max-width: 1024px) 100vw, 66vw"
              priority={idx === 0}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
            />
          </div>
        ))}
      </div>

      {/* Subtle Bottom Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"
      />

      {/* Top-Left Format Pill */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center gap-1.5">
        <span className="rounded-full bg-black/60 backdrop-blur-xl border border-white/15 px-3 py-1 font-mono text-[10px] text-[#F4F2ED]">
          {fileFormats.join(" · ")}
        </span>
      </div>

      {/* Prev / Next Frosted Controls */}
      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous preview image"
            className="apple-press absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 backdrop-blur-xl border border-white/15 text-[#F4F2ED] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black/75 transition-opacity cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next preview image"
            className="apple-press absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 backdrop-blur-xl border border-white/15 text-[#F4F2ED] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black/75 transition-opacity cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* Bottom-Center iOS Indicator Pill */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-xl border border-white/15 px-2.5 py-1.5"
          >
            {safeImages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                  activeIndex === idx
                    ? "w-4 bg-[#F4F2ED]"
                    : "w-1.5 bg-white/40 hover:bg-white/70"
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
