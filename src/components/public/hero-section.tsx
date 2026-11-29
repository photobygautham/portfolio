"use client";

import { CloudinaryImage } from "@/components/cloudinary-image";
import type { PublicPhoto } from "@/lib/queries";

export function HeroSection({
  siteTitle,
  tagline,
  heroPhoto,
}: {
  siteTitle: string;
  tagline: string;
  heroPhoto: PublicPhoto | null;
}) {
  return (
    <section
      className="relative flex min-h-[85svh] items-end overflow-hidden bg-black"
      aria-label="Hero"
    >
      {heroPhoto && (
        <CloudinaryImage
          publicId={heroPhoto.publicId}
          blurDataUrl={heroPhoto.blurDataUrl}
          alt={heroPhoto.altText}
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-70"
        />
      )}

      {/* Gradient overlay */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-32 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
          {siteTitle}
        </h1>
        {tagline && (
          <p className="mt-3 max-w-xl text-base text-white/70 sm:text-lg">{tagline}</p>
        )}
      </div>
    </section>
  );
}
