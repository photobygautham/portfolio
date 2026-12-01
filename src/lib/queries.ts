import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { cacheTag } from "next/cache";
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

async function attachTags(photoRows: Photo[]): Promise<PublicPhoto[]> {
  if (photoRows.length === 0) return [];

  const db = getDb();
  const photoTagRows = await db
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
        photoRows.map((p) => p.id)
      )
    );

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

export async function getPublishedPhotos(): Promise<PublicPhoto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);

  const db = getDb();
  const photoRows = await db
    .select()
    .from(photos)
    .where(eq(photos.published, true))
    .orderBy(asc(photos.position), desc(photos.createdAt));

  return attachTags(photoRows);
}

/**
 * Strictly returns ONLY published photos marked as featured,
 * ordered by featuredPosition (configurable in admin) then gallery order.
 */
export async function getFeaturedPhotos(): Promise<PublicPhoto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);

  const db = getDb();
  const photoRows = await db
    .select()
    .from(photos)
    .where(and(eq(photos.published, true), eq(photos.featured, true)))
    .orderBy(asc(photos.featuredPosition), asc(photos.position), desc(photos.createdAt));

  return attachTags(photoRows);
}

export async function getHeroPhotos(
  heroPhotoIds: string[] | null | undefined,
  legacyHeroPhotoId: string | null | undefined
): Promise<PublicPhoto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);

  const published = await getPublishedPhotos();
  if (published.length === 0) return [];

  const byId = new Map(published.map((p) => [p.id, p]));

  if (heroPhotoIds && heroPhotoIds.length > 0) {
    const ordered = heroPhotoIds
      .map((id) => byId.get(id))
      .filter((p): p is PublicPhoto => Boolean(p));
    if (ordered.length > 0) return ordered;
  }

  if (legacyHeroPhotoId) {
    const matched = byId.get(legacyHeroPhotoId);
    if (matched) return [matched];
  }

  const featured = await getFeaturedPhotos();
  if (featured.length > 0) return featured.slice(0, 5);

  return published.slice(0, 5);
}

export async function getPublishedAlbums(): Promise<PublicAlbum[]> {
  "use cache";
  cacheTag(CACHE_TAGS.albums);
  cacheTag(CACHE_TAGS.photos);

  const db = getDb();

  const [albumRows, membershipRows, photoRows] = await Promise.all([
    db
      .select()
      .from(albums)
      .where(eq(albums.published, true))
      .orderBy(asc(albums.position), desc(albums.createdAt)),
    db
      .select({
        albumId: albumPhotos.albumId,
        photoId: photos.id,
        publicId: photos.publicId,
        blurDataUrl: photos.blurDataUrl,
        width: photos.width,
        height: photos.height,
        altText: photos.altText,
      })
      .from(albumPhotos)
      .innerJoin(photos, eq(albumPhotos.photoId, photos.id))
      .where(eq(photos.published, true))
      .orderBy(asc(albumPhotos.position)),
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
  const firstPhotoByAlbum = new Map<
    string,
    Pick<Photo, "id" | "publicId" | "blurDataUrl" | "width" | "height" | "altText">
  >();

  for (const row of membershipRows) {
    countByAlbum.set(row.albumId, (countByAlbum.get(row.albumId) ?? 0) + 1);
    if (!firstPhotoByAlbum.has(row.albumId)) {
      firstPhotoByAlbum.set(row.albumId, {
        id: row.photoId,
        publicId: row.publicId,
        blurDataUrl: row.blurDataUrl,
        width: row.width,
        height: row.height,
        altText: row.altText,
      });
    }
  }

  return albumRows.map((album) => ({
    id: album.id,
    slug: album.slug,
    title: album.title,
    description: album.description,
    coverPhoto:
      (album.coverPhotoId ? photoById.get(album.coverPhotoId) : undefined) ??
      firstPhotoByAlbum.get(album.id) ??
      null,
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
  const publishedPhotosList = await attachTags(publishedPhotos);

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
