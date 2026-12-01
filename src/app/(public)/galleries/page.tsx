import type { Metadata } from "next";
import { getPublishedAlbums } from "@/lib/queries";
import { GalleriesMasonry } from "@/components/public/galleries-masonry";

export const metadata: Metadata = {
  title: "Galleries",
  description: "Browse photo galleries.",
};

export default async function GalleriesPage() {
  const albums = await getPublishedAlbums();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="mb-8 text-2xl font-bold tracking-tight">Galleries</h1>
      <GalleriesMasonry albums={albums} />
    </div>
  );
}
