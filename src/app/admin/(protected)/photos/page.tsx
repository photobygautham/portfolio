import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { albums } from "@/db/schema";
import { requireAdminPage } from "@/server/auth-guard";
import { getAdminPhotos } from "@/server/photos";
import { PhotosManager } from "@/components/admin/photos-manager";

async function PhotosContent() {
  await requireAdminPage();
  const db = getDb();
  const [photoList, albumList] = await Promise.all([
    getAdminPhotos(),
    db
      .select({ id: albums.id, title: albums.title })
      .from(albums)
      .orderBy(asc(albums.position), asc(albums.title)),
  ]);

  return <PhotosManager initialPhotos={photoList} albums={albumList} />;
}

export default function AdminPhotosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Photos</h1>
        <p className="text-sm text-muted-foreground">
          Edit details, organize into albums, reorder gallery order, or bulk delete.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-64 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        }
      >
        <PhotosContent />
      </Suspense>
    </div>
  );
}
