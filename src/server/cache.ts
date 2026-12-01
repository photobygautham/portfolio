import { revalidatePath, revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  photos: "photos",
  albums: "albums",
  tags: "tags",
  settings: "settings",
} as const;

export function revalidatePortfolio(albumSlugs?: string[]) {
  revalidateTag(CACHE_TAGS.photos, "max");
  revalidateTag(CACHE_TAGS.albums, "max");
  revalidateTag(CACHE_TAGS.tags, "max");
  revalidateTag(CACHE_TAGS.settings, "max");
  revalidatePath("/");
  revalidatePath("/galleries");
  revalidatePath("/albums");
  revalidatePath("/about");
  revalidatePath("/contact");
  revalidatePath("/sitemap.xml");

  if (albumSlugs) {
    for (const slug of albumSlugs) {
      revalidatePath(`/galleries/${slug}`);
      revalidatePath(`/albums/${slug}`);
    }
  }
}
