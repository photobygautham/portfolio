import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAdminAlbumDetail } from "@/server/albums";
import { requireAdminPage } from "@/server/auth-guard";
import { AlbumDetailManager } from "@/components/admin/album-detail-manager";

async function AlbumDetailContent({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const detail = await getAdminAlbumDetail(id);
  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{detail.album.title}</h1>
        <p className="text-sm text-muted-foreground">
          Add, remove, set cover photo, and reorder photos inside this album.
        </p>
      </div>
      <AlbumDetailManager
        album={detail.album}
        initialPhotos={detail.albumPhotos.map((entry) => entry.photo)}
        allPhotos={detail.allPhotos}
      />
    </div>
  );
}

export default function AdminAlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-96 w-full animate-pulse rounded-xl bg-muted" />}
    >
      <AlbumDetailContent params={params} />
    </Suspense>
  );
}
