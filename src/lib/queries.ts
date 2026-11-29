import { asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  albumPhotos,
  albums,
  photos,
  photoTags,
  siteSettings,
  tags,
  type Photo,
  type SiteSettings,
} from "@/db/schema";
import { CACHE_TAGS } from "@/server/cache";
import { cacheTag } from "next/cache";

export interface PublicPhoto extends Photo {
  tags: Array<{ id: string; name: string; slug: string }>;
}

export interface PublicAlbum {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverPhoto: Pick<
    Photo,
    "id" | "publicId" | "blurDataUrl" | "width" | "height" | "altText"
  > | null;
  photoCount: number;
  updatedAt: Date;
}

export interface AlbumWithPhotos {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverPhoto: Pick<
    Photo,
    "id" | "publicId" | "blurDataUrl" | "width" | "height" | "altText"
  > | null;
  photos: PublicPhoto[];
  updatedAt: Date;
}

export async function getPublishedPhotos(): Promise<PublicPhoto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);

  const db = getDb();

  const [photoRows, photoTagRows] = await Promise.all([
    db
      .select()
      .from(photos)
      .where(eq(photos.published, true))
      .orderBy(asc(photos.position), desc(photos.createdAt)),
    db
      .select({
        photoId: photoTags.photoId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(photoTags)
      .innerJoin(tags, eq(photoTags.tagId, tags.id))
      .innerJoin(photos, eq(photoTags.photoId, photos.id))
      .where(eq(photos.published, true)),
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

  return photoRows.map((photo) => ({
    ...photo,
    tags: tagsByPhoto.get(photo.id) ?? [],
  }));
}

export async function getFeaturedPhotos(): Promise<PublicPhoto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);

  const db = getDb();

  const [photoRows, photoTagRows] = await Promise.all([
    db
      .select()
      .from(photos)
      .where(eq(photos.published, true))
      .orderBy(asc(photos.position), desc(photos.createdAt)),
    db
      .select({
        photoId: photoTags.photoId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(photoTags)
      .innerJoin(tags, eq(photoTags.tagId, tags.id))
      .innerJoin(photos, eq(photoTags.photoId, photos.id))
      .where(eq(photos.published, true)),
  ]);

  // Filter to featured, use all published as fallback
  const featured = photoRows.filter((p) => p.featured);
  const source = featured.length > 0 ? featured : photoRows.slice(0, 12);

  const tagsByPhoto = new Map<
    string,
    Array<{ id: string; name: string; slug: string }>
  >();
  for (const row of photoTagRows) {
    const list = tagsByPhoto.get(row.photoId) ?? [];
    list.push({ id: row.id, name: row.name, slug: row.slug });
    tagsByPhoto.set(row.photoId, list);
  }

  return source.map((photo) => ({
    ...photo,
    tags: tagsByPhoto.get(photo.id) ?? [],
  }));
}

export async function getPublishedAlbums(): Promise<PublicAlbum[]> {
  "use cache";
  cacheTag(CACHE_TAGS.albums);

  const db = getDb();

  const [albumRows, membershipRows, photoRows] = await Promise.all([
    db
      .select()
      .from(albums)
      .where(eq(albums.published, true))
      .orderBy(asc(albums.position), desc(albums.createdAt)),
    db
      .select({ albumId: albumPhotos.albumId })
      .from(albumPhotos)
      .innerJoin(photos, eq(albumPhotos.photoId, photos.id))
      .where(eq(photos.published, true)),
    db
      .select({
        id: photos.id,
        publicId: photos.publicId,
        blurDataUrl: photos.blurDataUrl,
        width: photos.width,
        height: photos.height,
        altText: photos.altText,
      })
      .from(photos)
      .where(eq(photos.published, true)),
  ]);

  const photoById = new Map(photoRows.map((p) => [p.id, p]));
  const countByAlbum = new Map<string, number>();
  for (const row of membershipRows) {
    countByAlbum.set(row.albumId, (countByAlbum.get(row.albumId) ?? 0) + 1);
  }

  return albumRows.map((album) => ({
    id: album.id,
    slug: album.slug,
    title: album.title,
    description: album.description,
    coverPhoto: album.coverPhotoId ? (photoById.get(album.coverPhotoId) ?? null) : null,
    photoCount: countByAlbum.get(album.id) ?? 0,
    updatedAt: album.updatedAt,
  }));
}

export async function getAlbumBySlug(slug: string): Promise<AlbumWithPhotos | null> {
  "use cache";
  cacheTag(CACHE_TAGS.albums);
  cacheTag(CACHE_TAGS.photos);

  const db = getDb();

  const [album] = await db.select().from(albums).where(eq(albums.slug, slug)).limit(1);

  if (!album || !album.published) {
    return null;
  }

  const memberRows = await db
    .select({ position: albumPhotos.position, photo: photos })
    .from(albumPhotos)
    .innerJoin(photos, eq(albumPhotos.photoId, photos.id))
    .where(eq(albumPhotos.albumId, album.id))
    .orderBy(asc(albumPhotos.position), desc(photos.createdAt));

  const publishedPhotos = memberRows.filter((r) => r.photo.published).map((r) => r.photo);

  const photoTagRows =
    publishedPhotos.length > 0
      ? await db
          .select({
            photoId: photoTags.photoId,
            id: tags.id,
            name: tags.name,
            slug: tags.slug,
          })
          .from(photoTags)
          .innerJoin(tags, eq(photoTags.tagId, tags.id))
          .where(
            inArray(
              photoTags.photoId,
              publishedPhotos.map((p) => p.id)
            )
          )
      : [];

  const tagsByPhoto = new Map<
    string,
    Array<{ id: string; name: string; slug: string }>
  >();
  for (const row of photoTagRows) {
    const list = tagsByPhoto.get(row.photoId) ?? [];
    list.push({ id: row.id, name: row.name, slug: row.slug });
    tagsByPhoto.set(row.photoId, list);
  }

  const publishedPhotosList = publishedPhotos.map((photo) => ({
    ...photo,
    tags: tagsByPhoto.get(photo.id) ?? [],
  }));

  const coverPhoto = album.coverPhotoId
    ? (publishedPhotosList.find((p) => p.id === album.coverPhotoId) ??
      publishedPhotosList[0] ??
      null)
    : (publishedPhotosList[0] ?? null);

  return {
    id: album.id,
    slug: album.slug,
    title: album.title,
    description: album.description,
    coverPhoto,
    photos: publishedPhotosList,
    updatedAt: album.updatedAt,
  };
}

export async function getHeroPhoto(
  heroPhotoId: string | null | undefined
): Promise<PublicPhoto | null> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);

  const published = await getPublishedPhotos();
  if (published.length === 0) return null;

  if (heroPhotoId) {
    const matched = published.find((p) => p.id === heroPhotoId);
    if (matched) return matched;
  }

  return published.find((p) => p.featured) ?? published[0] ?? null;
}

export async function getAllTags(): Promise<
  Array<{ id: string; name: string; slug: string; photoCount: number }>
> {
  "use cache";
  cacheTag(CACHE_TAGS.tags);
  cacheTag(CACHE_TAGS.photos);

  const db = getDb();

  const rows = await db
    .select({
      id: tags.id,
      name: tags.name,
      slug: tags.slug,
      photoId: photoTags.photoId,
    })
    .from(tags)
    .innerJoin(photoTags, eq(photoTags.tagId, tags.id))
    .innerJoin(photos, eq(photoTags.photoId, photos.id))
    .where(eq(photos.published, true));

  const countByTag = new Map<
    string,
    { id: string; name: string; slug: string; count: number }
  >();
  for (const row of rows) {
    const existing = countByTag.get(row.id);
    if (existing) {
      existing.count++;
    } else {
      countByTag.set(row.id, { id: row.id, name: row.name, slug: row.slug, count: 1 });
    }
  }

  return Array.from(countByTag.values())
    .map(({ id, name, slug, count }) => ({ id, name, slug, photoCount: count }))
    .sort((a, b) => b.photoCount - a.photoCount);
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(CACHE_TAGS.settings);

  const db = getDb();

  const [row] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);

  if (row) {
    return row;
  }

  // Auto-create defaults
  const [created] = await db
    .insert(siteSettings)
    .values({ id: 1 })
    .onConflictDoNothing()
    .returning();

  if (created) return created;

  const [retried] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);

  if (!retried) throw new Error("Failed to initialize site settings");
  return retried;
}
