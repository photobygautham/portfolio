import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedAlbums } from "@/lib/queries";
import { CloudinaryImage } from "@/components/cloudinary-image";

export const metadata: Metadata = {
  title: "Albums",
  description: "Browse photo albums.",
};

export default async function AlbumsPage() {
  const albums = await getPublishedAlbums();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 text-2xl font-bold tracking-tight">Albums</h1>

      {albums.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No albums published yet.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((album) => (
            <Link
              key={album.id}
              href={`/albums/${album.slug}`}
              className="group overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                {album.coverPhoto ? (
                  <CloudinaryImage
                    publicId={album.coverPhoto.publicId}
                    blurDataUrl={album.coverPhoto.blurDataUrl}
                    alt={album.coverPhoto.altText}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    No cover
                  </div>
                )}
              </div>
              <div className="p-4">
                <h2 className="font-semibold group-hover:underline">{album.title}</h2>
                {album.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {album.description}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  {album.photoCount} photo{album.photoCount === 1 ? "" : "s"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
