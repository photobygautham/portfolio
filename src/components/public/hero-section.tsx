"use client";

import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { CloudinaryImage } from "@/components/cloudinary-image";
import type { PublicPhoto } from "@/lib/queries";

export function HeroSection({
  siteTitle,
  tagline,
  heroPhotos,
}: {
  siteTitle: string;
  tagline: string;
  heroPhotos: PublicPhoto[];
}) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);

  const count = heroPhotos.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goPrev = React.useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((i) => (i > 0 ? i - 1 : count - 1));
  }, [count]);

  const goNext = React.useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((i) => (i + 1) % count);
  }, [count]);

  React.useEffect(() => {
    if (count <= 1 || isPaused) return;
    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % count);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [count, isPaused]);

  const touchStartX = React.useRef<number | null>(null);

  return (
    <section
      id="home"
      className="relative flex min-h-[88svh] scroll-mt-16 items-end overflow-hidden bg-black"
      aria-label="Hero"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 50) {
          if (dx < 0) goNext();
          else goPrev();
        }
      }}
    >
      {/* Carousel slides */}
      {heroPhotos.map((photo, index) => {
        const isActive = index === safeIndex;
        return (
          <div
            key={photo.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-all duration-1000 ease-out ${
              isActive ? "scale-100 opacity-75" : "scale-105 opacity-0"
            }`}
          >
            <CloudinaryImage
              publicId={photo.publicId}
              blurDataUrl={photo.blurDataUrl}
              alt={photo.altText}
              fill
              priority={index === 0}
              sizes="100vw"
              className="object-cover"
            />
          </div>
        );
      })}

      {/* Gradient overlay */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15"
        aria-hidden="true"
      />

      {/* Carousel prev/next controls */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous hero photograph"
            className="absolute top-1/2 left-4 z-10 -translate-y-1/2 rounded-full bg-black/35 p-2 text-white/80 backdrop-blur-sm transition-all hover:bg-black/60 hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next hero photograph"
            className="absolute top-1/2 right-4 z-10 -translate-y-1/2 rounded-full bg-black/35 p-2 text-white/80 backdrop-blur-sm transition-all hover:bg-black/60 hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-32 pb-14 sm:px-6">
        <div className="max-w-2xl">
          <h1
            className="text-4xl font-bold tracking-tight text-white sm:text-6xl"
            style={{ fontFamily: "var(--font-hero-title, var(--font-sans))" }}
          >
            {siteTitle}
          </h1>
          {tagline && (
            <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-white/80 sm:text-lg">
              {tagline}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <a
            href="#featured"
            className="inline-flex items-center gap-1.5 text-xs tracking-widest text-white/65 uppercase transition-colors hover:text-white"
          >
            Explore
            <ChevronDown className="h-3.5 w-3.5 animate-bounce" />
          </a>

          {count > 1 && (
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Hero slide selector"
            >
              {heroPhotos.map((photo, index) => (
                <button
                  key={photo.id}
                  type="button"
                  role="tab"
                  aria-selected={index === safeIndex}
                  aria-label={`Show slide ${index + 1}`}
                  onClick={() => setActiveIndex(index)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === safeIndex
                      ? "w-6 bg-white"
                      : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
