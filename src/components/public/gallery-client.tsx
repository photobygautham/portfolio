"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { Lightbox } from "@/components/public/lightbox";
import type { PublicPhoto } from "@/lib/queries";

interface GalleryClientProps {
  photos: PublicPhoto[];
  tags: Array<{ id: string; name: string; slug: string; photoCount: number }>;
  initialTag?: string;
  openPhotoId?: string;
}

export function GalleryClient({
  photos,
  tags,
  initialTag,
  openPhotoId,
}: GalleryClientProps) {
  const router = useRouter();
  const [activeTag, setActiveTag] = React.useState<string | undefined>(initialTag);

  // Compute filtered list first so we can use it for the initial lightbox index
  const filtered = React.useMemo(() => {
    if (!activeTag) return photos;
    return photos.filter((p) => p.tags.some((t) => t.slug === activeTag));
  }, [photos, activeTag]);

  // Derive initial lightbox index against initially filtered list without an effect
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(() => {
    if (!openPhotoId) return null;
    const initialList = initialTag
      ? photos.filter((p) => p.tags.some((t) => t.slug === initialTag))
      : photos;
    const idx = initialList.findIndex((p) => p.id === openPhotoId);
    return idx !== -1 ? idx : null;
  });

  const handleTagClick = (slug: string | undefined) => {
    setActiveTag(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("tag", slug);
    else url.searchParams.delete("tag");
    url.searchParams.delete("photo");
    router.replace(url.pathname + url.search, { scroll: false });
  };

  const openPhoto = (index: number) => {
    setLightboxIndex(index);
    const url = new URL(window.location.href);
    url.searchParams.set("photo", filtered[index]!.id);
    router.replace(url.pathname + url.search, { scroll: false });
  };

  const closeLightbox = () => {
    setLightboxIndex(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("photo");
    router.replace(url.pathname + url.search, { scroll: false });
  };

  return (
    <>
      {/* Tag filter */}
      {tags.length > 0 && (
        <div
          className="mb-8 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by tag"
        >
          <button
            onClick={() => handleTagClick(undefined)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              !activeTag
                ? "bg-foreground text-background border-foreground"
                : "border-border text-muted-foreground hover:text-foreground hover:border-foreground"
            }`}
          >
            All ({photos.length})
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => handleTagClick(tag.slug)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                activeTag === tag.slug
                  ? "bg-foreground text-background border-foreground"
                  : "border-border text-muted-foreground hover:text-foreground hover:border-foreground"
              }`}
            >
              {tag.name} ({tag.photoCount})
            </button>
          ))}
        </div>
      )}

      {/* Photo grid */}
      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No photos in this category yet.
        </p>
      ) : (
        <div className="columns-2 gap-2 sm:columns-3 lg:columns-4">
          {filtered.map((photo, index) => (
            <button
              key={photo.id}
              onClick={() => openPhoto(index)}
              className="group relative mb-2 block w-full overflow-hidden rounded-sm bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`View ${photo.title}`}
            >
              <CloudinaryImage
                publicId={photo.publicId}
                blurDataUrl={photo.blurDataUrl}
                alt={photo.altText}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="w-full h-auto transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <Lightbox
          photos={filtered}
          initialIndex={lightboxIndex}
          onClose={closeLightbox}
        />
      )}
    </>
  );
}
