/**
 * Seed script: inserts sample data for local development.
 * Run with: pnpm db:seed
 *
 * Photos reference placeholder Cloudinary public_ids.
 * They will show broken images until real uploads are made in the admin,
 * but all DB relationships and counts will be populated correctly.
 */
import "dotenv/config";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { albumPhotos, albums, photoTags, photos, siteSettings, tags } from "./schema";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

async function main() {
  console.log("🌱 Seeding database…");

  // ── Site settings ──────────────────────────────────────────────────────────
  await db
    .insert(siteSettings)
    .values({
      id: 1,
      siteTitle: "Captured by Gautham",
      tagline: "Light, shadow, and quiet moments.",
      aboutText: [
        "Photography is how I slow down and notice the world.",
        "I'm drawn to natural light, candid portraits, and the geometry hidden in everyday scenes. Most of my work happens on street corners and hiking trails.",
        "All photos are shot on a full-frame mirrorless camera. Post-processing is kept minimal — the goal is to bring out what was already there.",
      ].join("\n\n"),
      contactEmail: "hello@example.com",
      socialLinks: {
        instagram: "https://instagram.com/yourusername",
        github: "https://github.com/yourusername",
      },
    })
    .onConflictDoNothing();

  console.log("  ✓ site_settings");

  // ── Tags ───────────────────────────────────────────────────────────────────
  const tagValues = [
    { name: "Landscape", slug: "landscape" },
    { name: "Street", slug: "street" },
    { name: "Portrait", slug: "portrait" },
    { name: "Monochrome", slug: "monochrome" },
    { name: "Nature", slug: "nature" },
  ];

  await db.insert(tags).values(tagValues).onConflictDoNothing();
  const tagRows = await db.select().from(tags);
  const tagBySlug = new Map(tagRows.map((t) => [t.slug, t]));

  console.log("  ✓ tags");

  // ── Photos ─────────────────────────────────────────────────────────────────
  // Using placeholder public_ids — replace with real Cloudinary public_ids
  // after uploading via the admin panel.
  const photoValues = [
    {
      publicId: "portfolio/sample-landscape-01",
      width: 4000,
      height: 2667,
      blurDataUrl:
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAoDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABgUE/8QAIhAAAQMDBQEAAAAAAAAAAAAAAQIDBAUREiExQWH/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AqdrhrRtmkRWwFVcjkk/cA3M5F2V1r3NiaTHAkEkj7GPnzQAB/9k=",
      title: "Golden Hour Ridge",
      caption: "Late afternoon light over the western ridge.",
      altText: "Mountain ridge bathed in golden sunset light",
      featured: true,
      published: true,
      position: 0,
      cameraMake: "Sony",
      cameraModel: "α7 IV",
      lensModel: "FE 24-70mm f/2.8 GM",
      focalLength: "35mm",
      aperture: "f/8",
      shutterSpeed: "1/250s",
      iso: 100,
    },
    {
      publicId: "portfolio/sample-street-01",
      width: 3000,
      height: 4500,
      blurDataUrl:
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAcEAABBAMBAAAAAAAAAAAAAAABAAIDEhMhUf/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCbm8hrWvNOxznHXEERERFP/9k=",
      title: "Morning Commute",
      caption: "A commuter's silhouette in the fog.",
      altText: "Silhouette of a person walking through morning fog on a city street",
      featured: true,
      published: true,
      position: 1,
      cameraMake: "Sony",
      cameraModel: "α7 IV",
      lensModel: "FE 85mm f/1.4 GM",
      focalLength: "85mm",
      aperture: "f/1.8",
      shutterSpeed: "1/1000s",
      iso: 400,
    },
    {
      publicId: "portfolio/sample-monochrome-01",
      width: 3500,
      height: 2333,
      blurDataUrl:
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAaEAADAAMBAAAAAAAAAAAAAAABAgMEEf/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCVst9BRRMjkJFaIiKPZQJEv//Z",
      title: "Still Water",
      caption: null,
      altText: "Calm lake surface reflecting dark clouds in black and white",
      featured: false,
      published: true,
      position: 2,
      cameraMake: "Sony",
      cameraModel: "α7 IV",
      lensModel: "FE 24-70mm f/2.8 GM",
      focalLength: "50mm",
      aperture: "f/11",
      shutterSpeed: "1/60s",
      iso: 200,
    },
    {
      publicId: "portfolio/sample-portrait-01",
      width: 2667,
      height: 4000,
      blurDataUrl:
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAZEAADAQEBAAAAAAAAAAAAAAAAAQIDEf/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCZTGraGEOuQ0RERFP/2Q==",
      title: "Market Vendor",
      caption: "A moment of stillness between customers.",
      altText: "Portrait of a market vendor pausing to look at the camera",
      featured: false,
      published: true,
      position: 3,
      cameraMake: "Sony",
      cameraModel: "α7 IV",
      lensModel: "FE 85mm f/1.4 GM",
      focalLength: "85mm",
      aperture: "f/2",
      shutterSpeed: "1/500s",
      iso: 800,
    },
    {
      publicId: "portfolio/sample-nature-01",
      width: 4000,
      height: 2667,
      blurDataUrl:
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAZEAADAQEBAAAAAAAAAAAAAAAAAQIREv/EABQBAQAAAAAAAAAAAAAAAAAAAAD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCZwVKrLIppKERERP/Z",
      title: "Forest Floor Detail",
      caption: "Macro look at moss and fallen leaves.",
      altText:
        "Close-up of vibrant green moss on a forest floor with scattered fallen leaves",
      featured: false,
      published: false, // draft — won't appear on public site
      position: 4,
      cameraMake: "Sony",
      cameraModel: "α7 IV",
      lensModel: "FE 90mm f/2.8 Macro",
      focalLength: "90mm",
      aperture: "f/4",
      shutterSpeed: "1/125s",
      iso: 640,
    },
  ];

  await db.insert(photos).values(photoValues).onConflictDoNothing();
  const photoRows = await db.select().from(photos);
  const photoByPublicId = new Map(photoRows.map((p) => [p.publicId, p]));

  console.log("  ✓ photos");

  // ── Photo → Tag links ──────────────────────────────────────────────────────
  const photoTagLinks: Array<{ photoId: string; tagId: string }> = [];

  const link = (publicId: string, slugs: string[]) => {
    const photo = photoByPublicId.get(publicId);
    if (!photo) return;
    for (const slug of slugs) {
      const tag = tagBySlug.get(slug);
      if (tag) photoTagLinks.push({ photoId: photo.id, tagId: tag.id });
    }
  };

  link("portfolio/sample-landscape-01", ["landscape", "nature"]);
  link("portfolio/sample-street-01", ["street", "monochrome"]);
  link("portfolio/sample-monochrome-01", ["monochrome", "landscape"]);
  link("portfolio/sample-portrait-01", ["portrait", "street"]);
  link("portfolio/sample-nature-01", ["nature"]);

  if (photoTagLinks.length > 0) {
    await db.insert(photoTags).values(photoTagLinks).onConflictDoNothing();
  }

  console.log("  ✓ photo_tags");

  // ── Albums ─────────────────────────────────────────────────────────────────
  const landscapePhoto = photoByPublicId.get("portfolio/sample-landscape-01");
  const streetPhoto = photoByPublicId.get("portfolio/sample-street-01");

  const albumValues = [
    {
      slug: "landscapes",
      title: "Landscapes",
      description: "Open skies, mountains, and water.",
      coverPhotoId: landscapePhoto?.id ?? null,
      published: true,
      position: 0,
    },
    {
      slug: "street-life",
      title: "Street Life",
      description: "Everyday moments in urban settings.",
      coverPhotoId: streetPhoto?.id ?? null,
      published: true,
      position: 1,
    },
  ];

  await db.insert(albums).values(albumValues).onConflictDoNothing();
  const albumRows = await db.select().from(albums);
  const albumBySlug = new Map(albumRows.map((a) => [a.slug, a]));

  console.log("  ✓ albums");

  // ── Album → Photo links ────────────────────────────────────────────────────
  const albumPhotoLinks: Array<{ albumId: string; photoId: string; position: number }> =
    [];

  const addToAlbum = (albumSlug: string, publicIds: string[]) => {
    const album = albumBySlug.get(albumSlug);
    if (!album) return;
    publicIds.forEach((pid, position) => {
      const photo = photoByPublicId.get(pid);
      if (photo) albumPhotoLinks.push({ albumId: album.id, photoId: photo.id, position });
    });
  };

  addToAlbum("landscapes", [
    "portfolio/sample-landscape-01",
    "portfolio/sample-monochrome-01",
  ]);
  addToAlbum("street-life", [
    "portfolio/sample-street-01",
    "portfolio/sample-portrait-01",
  ]);

  if (albumPhotoLinks.length > 0) {
    await db.insert(albumPhotos).values(albumPhotoLinks).onConflictDoNothing();
  }

  console.log("  ✓ album_photos");
  console.log("\n✅ Seed complete.");
  console.log(
    "\n⚠️  Sample photos use placeholder Cloudinary public_ids and will show\n   broken images until real photos are uploaded via the admin panel."
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
