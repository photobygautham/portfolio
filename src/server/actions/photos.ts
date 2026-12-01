"use server";

import { eq, inArray } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/db";
import { albums, photos } from "@/db/schema";
import {
  bulkDeletePhotosSchema,
  reorderIdsSchema,
  updatePhotoSchema,
} from "@/lib/validation";
import { requireAdmin } from "@/server/auth-guard";
import { revalidatePortfolio } from "@/server/cache";
import { deleteCloudinaryAssets } from "@/server/cloudinary";
import { syncPhotoAlbums, syncPhotoTags } from "@/server/photos";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function updatePhotoAction(
  input: z.infer<typeof updatePhotoSchema>
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = updatePhotoSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const db = getDb();
  const data = parsed.data;

  const [updated] = await db
    .update(photos)
    .set({
      title: data.title,
      caption: data.caption ?? null,
      altText: data.altText,
      featured: data.featured,
      published: data.published,
    })
    .where(eq(photos.id, data.id))
    .returning({ id: photos.id });

  if (!updated) {
    return { ok: false, error: "Photo not found" };
  }

  if (data.tags !== undefined) {
    await syncPhotoTags(data.id, data.tags);
  }

  if (data.albumIds !== undefined) {
    await syncPhotoAlbums(data.id, data.albumIds);
  }

  const allAlbumSlugs = (await db.select({ slug: albums.slug }).from(albums)).map(
    (a) => a.slug
  );
  revalidatePortfolio(allAlbumSlugs);

  return { ok: true };
}

export async function reorderPhotosAction(orderedIds: string[]): Promise<ActionResult> {
  await requireAdmin();

  const parsed = reorderIdsSchema.safeParse({ orderedIds });
  if (!parsed.success) {
    return { ok: false, error: "Invalid photo order payload" };
  }

  const db = getDb();
  await Promise.all(
    parsed.data.orderedIds.map((id, index) =>
      db.update(photos).set({ position: index }).where(eq(photos.id, id))
    )
  );

  revalidatePortfolio();
  return { ok: true };
}

export async function reorderFeaturedPhotosAction(
  orderedIds: string[]
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = reorderIdsSchema.safeParse({ orderedIds });
  if (!parsed.success) {
    return { ok: false, error: "Invalid featured photo order payload" };
  }

  const db = getDb();
  await Promise.all(
    parsed.data.orderedIds.map((id, index) =>
      db.update(photos).set({ featuredPosition: index }).where(eq(photos.id, id))
    )
  );

  revalidatePortfolio();
  return { ok: true };
}

export async function bulkDeletePhotosAction(ids: string[]): Promise<ActionResult> {
  await requireAdmin();

  const parsed = bulkDeletePhotosSchema.safeParse({ ids });
  if (!parsed.success) {
    return { ok: false, error: "Select at least one valid photo to delete" };
  }

  const db = getDb();
  const targetPhotos = await db
    .select({ id: photos.id, publicId: photos.publicId })
    .from(photos)
    .where(inArray(photos.id, parsed.data.ids));

  if (targetPhotos.length === 0) {
    return { ok: false, error: "No matching photos found" };
  }

  await deleteCloudinaryAssets(targetPhotos.map((p) => p.publicId));
  await db.delete(photos).where(
    inArray(
      photos.id,
      targetPhotos.map((p) => p.id)
    )
  );

  const allAlbumSlugs = (await db.select({ slug: albums.slug }).from(albums)).map(
    (a) => a.slug
  );
  revalidatePortfolio(allAlbumSlugs);

  return { ok: true };
}
