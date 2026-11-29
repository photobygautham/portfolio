import { Suspense } from "react";
import { asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { photos } from "@/db/schema";
import { getAdminAlbums } from "@/server/albums";
import { requireAdminPage } from "@/server/auth-guard";
import { AlbumsManager } from "@/components/admin/albums-manager";

async function AlbumsContent() {
  await requireAdminPage();
  const db = getDb();
  const [albumList, photoChoices] = await Promise.all([
    getAdminAlbums(),
    db
      .select({ id: photos.id, title: photos.title })
      .from(photos)
      .orderBy(asc(photos.position), desc(photos.createdAt)),
  ]);

  return <AlbumsManager initialAlbums={albumList} photoChoices={photoChoices} />;
}

export default function AdminAlbumsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Albums</h1>
        <p className="text-sm text-muted-foreground">
          Create, reorder, and organize curated photo collections.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        }
      >
        <AlbumsContent />
      </Suspense>
    </div>
  );
}
