"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Info, X } from "lucide-react";
import { CloudinaryImage } from "@/components/cloudinary-image";
import type { PublicPhoto } from "@/lib/queries";

interface LightboxProps {
  photos: PublicPhoto[];
  initialIndex: number;
  onClose: () => void;
}

export function Lightbox({ photos, initialIndex, onClose }: LightboxProps) {
  const [index, setIndex] = React.useState(initialIndex);
  const [showExif, setShowExif] = React.useState(true);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const photo = photos[index];

  const prev = React.useCallback(() => {
    setIndex((i) => (i > 0 ? i - 1 : photos.length - 1));
  }, [photos.length]);

  const next = React.useCallback(() => {
    setIndex((i) => (i < photos.length - 1 ? i + 1 : 0));
  }, [photos.length]);

  // Move focus into the dialog when opened
  React.useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  // Keyboard navigation
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
      if (e.key === "i" || e.key === "I") setShowExif((v) => !v);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, prev, next]);

  // Prevent body scroll
  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Touch swipe
  const touchStartX = React.useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 50) {
      if (dx < 0) next();
      else prev();
    }
  };

  if (!photo) return null;

  const exifParts = [
    photo.cameraModel ?? photo.cameraMake,
    photo.lensModel,
    photo.focalLength,
    photo.aperture,
    photo.shutterSpeed,
    photo.iso ? `ISO ${photo.iso}` : null,
  ].filter(Boolean);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.altText}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top-right controls */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        {exifParts.length > 0 && (
          <button
            type="button"
            onClick={() => setShowExif((v) => !v)}
            className={`rounded-full p-2 text-white transition-colors ${
              showExif ? "bg-white/20 hover:bg-white/30" : "bg-black/60 hover:bg-black/80"
            }`}
            aria-label={showExif ? "Hide EXIF details" : "Show EXIF details"}
            aria-pressed={showExif}
            title="Toggle EXIF details (I)"
          >
            <Info className="h-5 w-5" />
          </button>
        )}
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
          aria-label="Close lightbox"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Previous */}
      {photos.length > 1 && (
        <button
          type="button"
          onClick={prev}
          className="absolute top-1/2 left-3 z-10 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
          aria-label="Previous photo"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      {/* Image */}
      <div className="relative mx-auto flex h-full max-h-screen w-full max-w-5xl items-center justify-center px-14 py-14">
        <div className="relative max-h-[80vh] max-w-full">
          <CloudinaryImage
            publicId={photo.publicId}
            blurDataUrl={photo.blurDataUrl}
            alt={photo.altText}
            width={photo.width}
            height={photo.height}
            sizes="(max-width: 1024px) 90vw, 80vw"
            className="max-h-[80vh] w-auto rounded-sm object-contain"
            priority
          />
        </div>
      </div>

      {/* Next */}
      {photos.length > 1 && (
        <button
          type="button"
          onClick={next}
          className="absolute top-1/2 right-3 z-10 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
          aria-label="Next photo"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}

      {/* Info panel */}
      <div className="pointer-events-none absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/90 to-transparent px-6 pt-10 pb-5 text-white">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-sm font-semibold">{photo.title}</h2>
          {photo.caption && <p className="mt-1 text-xs text-white/70">{photo.caption}</p>}
          {showExif && exifParts.length > 0 && (
            <p className="mt-1 text-[11px] text-white/60">{exifParts.join(" · ")}</p>
          )}
          {photo.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {photo.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/75"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}
          {photos.length > 1 && (
            <p className="mt-2 text-[10px] text-white/45">
              {index + 1} / {photos.length}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
