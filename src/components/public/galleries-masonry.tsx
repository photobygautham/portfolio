import Link from "next/link";
import type { PublicAlbum } from "@/lib/queries";
import { CloudinaryImage } from "@/components/cloudinary-image";

export function GalleriesMasonry({ albums }: { albums: PublicAlbum[] }) {
  if (albums.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        No galleries published yet.
      </p>
    );
  }

  return (
    <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3">
      {albums.map((album) => (
        <Link
          key={album.id}
          href={`/galleries/${album.slug}`}
          className="group block break-inside-avoid overflow-hidden rounded-sm border border-border/60 bg-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <div className="relative overflow-hidden bg-muted">
            {album.coverPhoto ? (
              <CloudinaryImage
                publicId={album.coverPhoto.publicId}
                blurDataUrl={album.coverPhoto.blurDataUrl}
                alt={album.coverPhoto.altText}
                width={album.coverPhoto.width}
                height={album.coverPhoto.height}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="h-auto w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center text-xs text-muted-foreground">
                No cover image
              </div>
            )}
          </div>
          <div className="p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold tracking-tight transition-colors group-hover:underline">
                {album.title}
              </h3>
              <span className="shrink-0 text-xs text-muted-foreground">
                {album.photoCount} {album.photoCount === 1 ? "photo" : "photos"}
              </span>
            </div>
            {album.description && (
              <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                {album.description}
              </p>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
