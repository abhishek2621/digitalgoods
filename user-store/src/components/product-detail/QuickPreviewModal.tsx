/**
 * ============================================================================
 * FILE: src/components/product-detail/QuickPreviewModal.tsx
 * PURPOSE: Full-page lightbox viewer for inspecting product gallery images
 *          across mobile phones and desktop screens, with portal mounting,
 *          Escape dismissal, keyboard arrows, touch swipe, and crisp dot controls.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting full-screen lightbox layout, controls, or image fit mode
 * - Changing keyboard shortcuts, swipe threshold, or fallback gallery image
 *
 * DO NOT MODIFY HERE FOR:
 * - Inline 16:9 product page hero carousel — see ProductHeroSlider.tsx
 * - Opening/closing modal state or initialIndex tracking — see ProductDetailClient.tsx
 * ============================================================================
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useEscapeKey } from "@/lib/useEscapeKey";

interface QuickPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  images: string[];
  initialIndex?: number;
}

function LightboxSliderBody({
  onClose,
  title,
  images,
  initialIndex,
}: Omit<QuickPreviewModalProps, "isOpen">) {
  // [CONFIG]: Fallback lightbox image when galleryUrls is empty
  const safeImages =
    images.length > 0 ? images : ["/images/hero/featured-drop.svg"];
  const hasMultiple = safeImages.length > 1;
  const clampedStart = Math.min(
    Math.max(0, initialIndex ?? 0),
    safeImages.length - 1
  );

  const [activeIndex, setActiveIndex] = useState(clampedStart);
  const touchStartX = useRef<number | null>(null);

  const goPrev = () =>
    setActiveIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
  const goNext = () =>
    setActiveIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));

  // [CONFIG]: Lightbox keyboard navigation & body scroll lock while open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (!hasMultiple) return;
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === 0 ? safeImages.length - 1 : prev - 1
        );
      } else if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === safeImages.length - 1 ? 0 : prev + 1
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [hasMultiple, safeImages.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    // [CONFIG]: Minimum horizontal touch swipe distance (40px) to navigate slides
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goPrev();
    else goNext();
  };

  return (
    <div className="animate-fade-up relative z-10 flex h-[100dvh] w-full flex-col bg-[#0c0c0b]/95 backdrop-blur-2xl">
      {/* Top Full-Page Viewer Header */}
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 sm:px-6 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <h3 className="text-sm sm:text-base font-semibold text-[#F4F2ED] truncate">
            {title}
          </h3>
          {hasMultiple && (
            <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] text-[#ABA59B]">
              {activeIndex + 1} / {safeImages.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close full-screen preview"
          className="apple-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-[#F4F2ED] hover:bg-white/[0.16] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      {/* Full-Viewport Sliding Photo Stage */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 min-h-0 w-full overflow-hidden select-none"
      >
        <div
          className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {safeImages.map((src, idx) => (
            <div
              key={`${src}-${idx}`}
              className="relative h-full w-full shrink-0 flex items-center justify-center p-3 sm:p-8"
            >
              <div className="relative h-full w-full max-w-6xl">
                <Image
                  src={src}
                  alt={`${title} preview ${idx + 1}`}
                  fill
                  sizes="100vw"
                  priority={idx === clampedStart}
                  className="object-contain"
                />
              </div>
            </div>
          ))}
        </div>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="apple-press absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/65 backdrop-blur-xl border border-white/15 text-[#F4F2ED] hover:bg-black/85 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="apple-press absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/65 backdrop-blur-xl border border-white/15 text-[#F4F2ED] hover:bg-black/85 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnail / Dot Pagination Bar */}
      <footer className="border-t border-white/10 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] flex items-center justify-center gap-2.5">
        {hasMultiple ? (
          <div className="flex items-center gap-2">
            {safeImages.map((src, idx) => (
              <button
                key={`${src}-thumb-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View slide ${idx + 1}`}
                className={cn(
                  "relative h-10 w-14 overflow-hidden rounded-lg border transition-all cursor-pointer",
                  activeIndex === idx
                    ? "border-accent-warm ring-2 ring-accent-warm/40 opacity-100"
                    : "border-white/15 opacity-55 hover:opacity-90"
                )}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        ) : (
          <p className="font-mono text-[11px] text-[#78736B]">
            Tap X or press Esc to close
          </p>
        )}
      </footer>
    </div>
  );
}

export function QuickPreviewModal({
  isOpen,
  onClose,
  title,
  images,
  initialIndex = 0,
}: QuickPreviewModalProps) {
  useEscapeKey(isOpen, onClose);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} full-screen preview`}
    >
      <LightboxSliderBody
        onClose={onClose}
        title={title}
        images={images}
        initialIndex={initialIndex}
      />
    </div>,
    document.body
  );
}
