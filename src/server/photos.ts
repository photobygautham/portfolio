import { asc, desc, eq, inArray, max } from "drizzle-orm";
import { getDb } from "@/db";
import { albumPhotos, albums, photos, photoTags, tags, type Photo } from "@/db/schema";
import { slugify, type createPhotoSchema } from "@/lib/validation";
import type { z } from "zod";

export interface PhotoWithRelations extends Photo {
  tags: Array<{ id: string; name: string; slug: string }>;
  albums: Array<{ id: string; title: string; slug: string }>;
}

export async function syncPhotoTags(
  photoId: string,
  rawTagNames: string[]
): Promise<void> {
  const db = getDb();
  const normalized = new Map<string, string>();

  for (const raw of rawTagNames) {
    const trimmed = raw.trim();
    const slug = slugify(trimmed);
    if (slug && !normalized.has(slug)) {
      normalized.set(slug, trimmed);
    }
  }

  await db.delete(photoTags).where(eq(photoTags.photoId, photoId));

  if (normalized.size === 0) {
    return;
  }

  const values = Array.from(normalized.entries()).map(([slug, name]) => ({
    name,
    slug,
  }));

  await db.insert(tags).values(values).onConflictDoNothing({ target: tags.slug });

  const slugs = Array.from(normalized.keys());
  const tagRows = await db.select().from(tags).where(inArray(tags.slug, slugs));

  if (tagRows.length > 0) {
    await db
      .insert(photoTags)
      .values(tagRows.map((tag) => ({ photoId, tagId: tag.id })))
      .onConflictDoNothing();
  }
}

export async function syncPhotoAlbums(
  photoId: string,
  targetAlbumIds: string[]
): Promise<void> {
  const db = getDb();
  const uniqueIds = Array.from(new Set(targetAlbumIds));

  const existing = await db
    .select()
    .from(albumPhotos)
    .where(eq(albumPhotos.photoId, photoId));
  const existingMap = new Map(existing.map((row) => [row.albumId, row.position]));

  await db.delete(albumPhotos).where(eq(albumPhotos.photoId, photoId));

  if (uniqueIds.length === 0) {
    return;
  }

  const rowsToInsert: Array<{ albumId: string; photoId: string; position: number }> = [];

  for (const albumId of uniqueIds) {
    const existingPos = existingMap.get(albumId);
    if (existingPos !== undefined) {
      rowsToInsert.push({ albumId, photoId, position: existingPos });
    } else {
      const [maxRow] = await db
        .select({ maxPos: max(albumPhotos.position) })
        .from(albumPhotos)
        .where(eq(albumPhotos.albumId, albumId));
      rowsToInsert.push({
        albumId,
        photoId,
        position: (maxRow?.maxPos ?? -1) + 1,
      });
    }
  }

  await db.insert(albumPhotos).values(rowsToInsert).onConflictDoNothing();
}

export async function createPhotoRecord(
  input: z.infer<typeof createPhotoSchema>
): Promise<Photo> {
  const db = getDb();

  const [maxPosRow] = await db
    .select({
      maxPos: max(photos.position),
      maxFeaturedPos: max(photos.featuredPosition),
    })
    .from(photos);
  const nextPosition = (maxPosRow?.maxPos ?? -1) + 1;
  const nextFeaturedPosition = (maxPosRow?.maxFeaturedPos ?? -1) + 1;

  const [created] = await db
    .insert(photos)
    .values({
      publicId: input.publicId,
      width: input.width,
      height: input.height,
      blurDataUrl: input.blurDataUrl,
      title: input.title,
      caption: input.caption ?? null,
      altText: input.altText,
      featured: input.featured,
      featuredPosition: nextFeaturedPosition,
      published: input.published,
      position: nextPosition,
      takenAt: input.exif?.takenAt ? new Date(input.exif.takenAt) : null,
      cameraMake: input.exif?.cameraMake ?? null,
      cameraModel: input.exif?.cameraModel ?? null,
      lensModel: input.exif?.lensModel ?? null,
      focalLength: input.exif?.focalLength ?? null,
      aperture: input.exif?.aperture ?? null,
      shutterSpeed: input.exif?.shutterSpeed ?? null,
      iso: input.exif?.iso ?? null,
    })
    .returning();

  if (!created) {
    throw new Error("Failed to insert photo record");
  }

  if (input.tags.length > 0) {
    await syncPhotoTags(created.id, input.tags);
  }

  if (input.albumId) {
    await syncPhotoAlbums(created.id, [input.albumId]);
  }

  return created;
}

export async function getAdminPhotos(): Promise<PhotoWithRelations[]> {
  const db = getDb();

  const [photoRows, photoTagRows, albumPhotoRows] = await Promise.all([
    db.select().from(photos).orderBy(asc(photos.position), desc(photos.createdAt)),
    db
      .select({
        photoId: photoTags.photoId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(photoTags)
      .innerJoin(tags, eq(photoTags.tagId, tags.id)),
    db
      .select({
        photoId: albumPhotos.photoId,
        id: albums.id,
        title: albums.title,
        slug: albums.slug,
      })
      .from(albumPhotos)
      .innerJoin(albums, eq(albumPhotos.albumId, albums.id)),
  ]);

  const tagsByPhoto = new Map<
    string,
    Array<{ id: string; name: string; slug: string }>
  >();
  for (const row of photoTagRows) {
    const list = tagsByPhoto.get(row.photoId) ?? [];
    list.push({ id: row.id, name: row.name, slug: row.slug });
    tagsByPhoto.set(row.photoId, list);
  }

  const albumsByPhoto = new Map<
    string,
    Array<{ id: string; title: string; slug: string }>
  >();
  for (const row of albumPhotoRows) {
    const list = albumsByPhoto.get(row.photoId) ?? [];
    list.push({ id: row.id, title: row.title, slug: row.slug });
    albumsByPhoto.set(row.photoId, list);
  }

  return photoRows.map((photo) => ({
    ...photo,
    tags: tagsByPhoto.get(photo.id) ?? [],
    albums: albumsByPhoto.get(photo.id) ?? [],
  }));
}
