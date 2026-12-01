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
  showTitle?: boolean;
}

export function GalleryClient({
  photos,
  tags,
  initialTag,
  openPhotoId,
  showTitle = true,
}: GalleryClientProps) {
  const router = useRouter();
  const [activeTag, setActiveTag] = React.useState<string | undefined>(initialTag);

  const filtered = React.useMemo(() => {
    if (!activeTag) return photos;
    return photos.filter((p) => p.tags.some((t) => t.slug === activeTag));
  }, [photos, activeTag]);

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
      {tags.length > 0 && (
        <div
          className="mb-8 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by tag"
        >
          <button
            type="button"
            onClick={() => handleTagClick(undefined)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              !activeTag
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
            }`}
          >
            All ({photos.length})
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => handleTagClick(tag.slug)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                activeTag === tag.slug
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
              }`}
            >
              {tag.name} ({tag.photoCount})
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No photos in this gallery yet.
        </p>
      ) : (
        <div className="columns-1 gap-3 sm:columns-2 lg:columns-3">
          {filtered.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => openPhoto(index)}
              className="group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-sm bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label={`View ${photo.title}`}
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
      )}

      {lightboxIndex !== null && (
        <Lightbox
          photos={filtered}
          initialIndex={lightboxIndex}
          showTitle={showTitle}
          onClose={closeLightbox}
        />
      )}
    </>
  );
}
