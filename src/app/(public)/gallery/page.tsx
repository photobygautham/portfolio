import { Suspense } from "react";
import type { Metadata } from "next";
import { getAllTags, getPublishedPhotos, type PublicPhoto } from "@/lib/queries";
import { GalleryClient } from "@/components/public/gallery-client";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Browse all photographs.",
};

async function GalleryContent({
  photos,
  tags,
  searchParams,
}: {
  photos: PublicPhoto[];
  tags: Array<{ id: string; name: string; slug: string; photoCount: number }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const activeTag = typeof sp.tag === "string" ? sp.tag : undefined;
  const openPhotoId = typeof sp.photo === "string" ? sp.photo : undefined;

  return (
    <GalleryClient
      photos={photos}
      tags={tags}
      initialTag={activeTag}
      openPhotoId={openPhotoId}
    />
  );
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [photos, tags] = await Promise.all([getPublishedPhotos(), getAllTags()]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 text-2xl font-bold tracking-tight">Gallery</h1>
      <Suspense fallback={<GalleryClient photos={photos} tags={tags} />}>
        <GalleryContent photos={photos} tags={tags} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
