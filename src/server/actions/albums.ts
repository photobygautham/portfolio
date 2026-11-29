"use server";

import { eq, max } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/db";
import { albumPhotos, albums } from "@/db/schema";
import { albumInputSchema, reorderIdsSchema } from "@/lib/validation";
import { requireAdmin } from "@/server/auth-guard";
import { revalidatePortfolio } from "@/server/cache";

export interface AlbumActionResult {
  ok: boolean;
  id?: string;
  error?: string;
}

export async function createAlbumAction(
  input: z.infer<typeof albumInputSchema>
): Promise<AlbumActionResult> {
  await requireAdmin();

  const parsed = albumInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid album data" };
  }

  const db = getDb();
  const [existingSlug] = await db
    .select({ id: albums.id })
    .from(albums)
    .where(eq(albums.slug, parsed.data.slug))
    .limit(1);

  if (existingSlug) {
    return { ok: false, error: `Slug "${parsed.data.slug}" is already in use` };
  }

  const [maxPos] = await db.select({ maxPos: max(albums.position) }).from(albums);
  const nextPosition = (maxPos?.maxPos ?? -1) + 1;

  const [created] = await db
    .insert(albums)
    .values({
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      coverPhotoId: parsed.data.coverPhotoId ?? null,
      published: parsed.data.published,
      position: nextPosition,
    })
    .returning();

  if (!created) {
    return { ok: false, error: "Failed to create album" };
  }

  revalidatePortfolio([created.slug]);
  return { ok: true, id: created.id };
}

export async function updateAlbumAction(
  albumId: string,
  input: z.infer<typeof albumInputSchema>
): Promise<AlbumActionResult> {
  await requireAdmin();

  const parsed = albumInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid album data" };
  }

  const db = getDb();
  const [current] = await db
    .select({ id: albums.id, slug: albums.slug })
    .from(albums)
    .where(eq(albums.id, albumId))
    .limit(1);

  if (!current) {
    return { ok: false, error: "Album not found" };
  }

  if (parsed.data.slug !== current.slug) {
    const [conflict] = await db
      .select({ id: albums.id })
      .from(albums)
      .where(eq(albums.slug, parsed.data.slug))
      .limit(1);
    if (conflict) {
      return { ok: false, error: `Slug "${parsed.data.slug}" is already in use` };
    }
  }

  await db
    .update(albums)
    .set({
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      coverPhotoId: parsed.data.coverPhotoId ?? null,
      published: parsed.data.published,
    })
    .where(eq(albums.id, albumId));

  revalidatePortfolio([current.slug, parsed.data.slug]);
  return { ok: true, id: albumId };
}

export async function deleteAlbumAction(albumId: string): Promise<AlbumActionResult> {
  await requireAdmin();

  const db = getDb();
  const [deleted] = await db
    .delete(albums)
    .where(eq(albums.id, albumId))
    .returning({ slug: albums.slug });

  if (!deleted) {
    return { ok: false, error: "Album not found" };
  }

  revalidatePortfolio([deleted.slug]);
  return { ok: true };
}

export async function reorderAlbumsAction(
  orderedIds: string[]
): Promise<AlbumActionResult> {
  await requireAdmin();

  const parsed = reorderIdsSchema.safeParse({ orderedIds });
  if (!parsed.success) {
    return { ok: false, error: "Invalid album order payload" };
  }

  const db = getDb();
  await Promise.all(
    parsed.data.orderedIds.map((id, index) =>
      db.update(albums).set({ position: index }).where(eq(albums.id, id))
    )
  );

  revalidatePortfolio();
  return { ok: true };
}

export async function updateAlbumPhotosAction(
  albumId: string,
  orderedPhotoIds: string[]
): Promise<AlbumActionResult> {
  await requireAdmin();

  const db = getDb();
  const [album] = await db
    .select({ id: albums.id, slug: albums.slug })
    .from(albums)
    .where(eq(albums.id, albumId))
    .limit(1);

  if (!album) {
    return { ok: false, error: "Album not found" };
  }

  const uniquePhotoIds = Array.from(new Set(orderedPhotoIds));

  await db.delete(albumPhotos).where(eq(albumPhotos.albumId, albumId));

  if (uniquePhotoIds.length > 0) {
    await db.insert(albumPhotos).values(
      uniquePhotoIds.map((photoId, index) => ({
        albumId,
        photoId,
        position: index,
      }))
    );
  }

  revalidatePortfolio([album.slug]);
  return { ok: true, id: albumId };
}
