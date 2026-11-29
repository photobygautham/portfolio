import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { albumPhotos, albums, photos, type Album, type Photo } from "@/db/schema";

export interface AdminAlbumItem extends Album {
  coverPhoto: Pick<
    Photo,
    "id" | "publicId" | "title" | "blurDataUrl" | "width" | "height"
  > | null;
  photoCount: number;
}

export interface AlbumPhotoEntry {
  photo: Photo;
  position: number;
}

export async function getAdminAlbums(): Promise<AdminAlbumItem[]> {
  const db = getDb();

  const [albumRows, membershipRows, photoRows] = await Promise.all([
    db.select().from(albums).orderBy(asc(albums.position), desc(albums.createdAt)),
    db.select({ albumId: albumPhotos.albumId }).from(albumPhotos),
    db
      .select({
        id: photos.id,
        publicId: photos.publicId,
        title: photos.title,
        blurDataUrl: photos.blurDataUrl,
        width: photos.width,
        height: photos.height,
      })
      .from(photos),
  ]);

  const photoById = new Map(photoRows.map((p) => [p.id, p]));
  const countByAlbum = new Map<string, number>();
  for (const row of membershipRows) {
    countByAlbum.set(row.albumId, (countByAlbum.get(row.albumId) ?? 0) + 1);
  }

  return albumRows.map((album) => ({
    ...album,
    coverPhoto: album.coverPhotoId ? (photoById.get(album.coverPhotoId) ?? null) : null,
    photoCount: countByAlbum.get(album.id) ?? 0,
  }));
}

export async function getAdminAlbumDetail(albumId: string): Promise<{
  album: Album;
  albumPhotos: AlbumPhotoEntry[];
  allPhotos: Photo[];
} | null> {
  const db = getDb();

  const [album] = await db.select().from(albums).where(eq(albums.id, albumId)).limit(1);
  if (!album) {
    return null;
  }

  const [memberRows, allPhotos] = await Promise.all([
    db
      .select({
        position: albumPhotos.position,
        photo: photos,
      })
      .from(albumPhotos)
      .innerJoin(photos, eq(albumPhotos.photoId, photos.id))
      .where(eq(albumPhotos.albumId, albumId))
      .orderBy(asc(albumPhotos.position), desc(photos.createdAt)),
    db.select().from(photos).orderBy(asc(photos.position), desc(photos.createdAt)),
  ]);

  return {
    album,
    albumPhotos: memberRows,
    allPhotos,
  };
}
