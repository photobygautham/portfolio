import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { albums } from "@/db/schema";
import { requireAdminPage } from "@/server/auth-guard";
import { PhotoUploader } from "@/components/admin/photo-uploader";

async function UploadContent() {
  await requireAdminPage();
  const db = getDb();
  const albumList = await db
    .select({ id: albums.id, title: albums.title })
    .from(albums)
    .orderBy(asc(albums.position), asc(albums.title));

  return <PhotoUploader albums={albumList} />;
}

export default function AdminUploadPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Upload Photos</h1>
        <p className="text-sm text-muted-foreground">
          Client-side downscaling (3000px max edge), EXIF extraction, and direct signed
          uploads to Cloudinary.
        </p>
      </div>
      <Suspense
        fallback={<div className="h-64 w-full animate-pulse rounded-xl bg-muted" />}
      >
        <UploadContent />
      </Suspense>
    </div>
  );
}
