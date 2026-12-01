import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { buildCloudinaryUrl } from "@/lib/cloudinary-url";
import { getAlbumBySlug, getSiteSettings, type PublicPhoto } from "@/lib/queries";
import { GalleryClient } from "@/components/public/gallery-client";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const album = await getAlbumBySlug(slug);
  if (!album) return {};

  const description = album.description ?? `Browse photos in the ${album.title} gallery.`;
  const ogImages = album.coverPhoto
    ? [
        {
          url: buildCloudinaryUrl(album.coverPhoto.publicId, 1200),
          width: 1200,
          alt: album.coverPhoto.altText,
        },
      ]
    : undefined;

  return {
    title: album.title,
    description,
    openGraph: {
      title: album.title,
      description,
      type: "website",
      images: ogImages,
    },
  };
}

async function GalleryView({
  photos,
  showTitle,
  searchParams,
}: {
  photos: PublicPhoto[];
  showTitle: boolean;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const openPhotoId = typeof sp.photo === "string" ? sp.photo : undefined;
  return (
    <GalleryClient
      photos={photos}
      tags={[]}
      openPhotoId={openPhotoId}
      showTitle={showTitle}
    />
  );
}

async function GalleryContent({ params, searchParams }: Props) {
  const { slug } = await params;
  const [album, settings] = await Promise.all([getAlbumBySlug(slug), getSiteSettings()]);
  if (!album) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-2">
        <Link
          href="/galleries"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All galleries
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{album.title}</h1>
        {album.description && (
          <p className="max-w-2xl text-muted-foreground">{album.description}</p>
        )}
        <p className="text-sm text-muted-foreground">
          {album.photos.length} photo{album.photos.length === 1 ? "" : "s"}
        </p>
      </div>

      <Suspense
        fallback={
          <GalleryClient
            photos={album.photos}
            tags={[]}
            showTitle={settings.showPhotoTitles}
          />
        }
      >
        <GalleryView
          photos={album.photos}
          showTitle={settings.showPhotoTitles}
          searchParams={searchParams}
        />
      </Suspense>
    </div>
  );
}

export default function GalleryDetailPage({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="mb-8 h-8 w-48 animate-pulse rounded bg-muted" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/3] animate-pulse rounded-sm bg-muted" />
            ))}
          </div>
        </div>
      }
    >
      <GalleryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
