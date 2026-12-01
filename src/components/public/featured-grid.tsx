"use client";

import * as React from "react";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { Lightbox } from "@/components/public/lightbox";
import type { PublicPhoto } from "@/lib/queries";

export function FeaturedGrid({
  photos,
  showTitle,
}: {
  photos: PublicPhoto[];
  showTitle: boolean;
}) {
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  if (photos.length === 0) {
    return (
      <p className="py-10 text-sm text-muted-foreground">
        No featured photographs selected yet. Mark photos as Featured in the admin panel
        to highlight them here.
      </p>
    );
  }

  return (
    <>
      <div className="columns-1 gap-3 sm:columns-2 lg:columns-3">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setLightboxIndex(index)}
            className="group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-sm bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label={`View ${photo.altText}`}
          >
            <CloudinaryImage
              publicId={photo.publicId}
              blurDataUrl={photo.blurDataUrl}
              alt={photo.altText}
              width={photo.width}
              height={photo.height}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>

      {lightboxIndex !== null && (
        <Lightbox
          photos={photos}
          initialIndex={lightboxIndex}
          showTitle={showTitle}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
}
