import { z } from "zod";

export const ALLOWED_UPLOAD_FOLDER = "portfolio/photos" as const;

export const signUploadRequestSchema = z.object({
  folder: z.literal(ALLOWED_UPLOAD_FOLDER).optional().default(ALLOWED_UPLOAD_FOLDER),
});

export const exifMetadataSchema = z.object({
  takenAt: z.string().datetime({ offset: true }).nullable().optional(),
  cameraMake: z.string().trim().max(120).nullable().optional(),
  cameraModel: z.string().trim().max(120).nullable().optional(),
  lensModel: z.string().trim().max(160).nullable().optional(),
  focalLength: z.string().trim().max(40).nullable().optional(),
  aperture: z.string().trim().max(40).nullable().optional(),
  shutterSpeed: z.string().trim().max(40).nullable().optional(),
  iso: z.number().int().positive().max(1000000).nullable().optional(),
});

export const createPhotoSchema = z.object({
  publicId: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine((val) => val.startsWith(`${ALLOWED_UPLOAD_FOLDER}/`), {
      message: "Invalid Cloudinary public_id folder prefix",
    }),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  blurDataUrl: z
    .string()
    .min(1)
    .max(16384)
    .refine((val) => val.startsWith("data:image/"), {
      message: "blurDataUrl must be a data:image/ URL",
    }),
  title: z.string().trim().min(1, "Title is required").max(200),
  caption: z.string().trim().max(2000).nullable().optional(),
  altText: z.string().trim().min(1, "Alt text is required").max(500),
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(false),
  albumId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(25).optional().default([]),
  exif: exifMetadataSchema.optional(),
});

export const updatePhotoSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, "Title is required").max(200),
  caption: z.string().trim().max(2000).nullable().optional(),
  altText: z.string().trim().min(1, "Alt text is required").max(500),
  featured: z.boolean(),
  published: z.boolean(),
  albumIds: z.array(z.string().uuid()).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
});

export const reorderIdsSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export const bulkDeletePhotosSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
});

export const albumInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message: "Slug must contain lowercase letters, numbers, and hyphens only",
    }),
  description: z.string().trim().max(2000).nullable().optional(),
  coverPhotoId: z.string().uuid().nullable().optional(),
  published: z.boolean().default(false),
  photoIds: z.array(z.string().uuid()).optional(),
});

export const socialLinksSchema = z.object({
  instagram: z.string().trim().url().or(z.literal("")).optional(),
  github: z.string().trim().url().or(z.literal("")).optional(),
  x: z.string().trim().url().or(z.literal("")).optional(),
  threads: z.string().trim().url().or(z.literal("")).optional(),
  flickr: z.string().trim().url().or(z.literal("")).optional(),
  website: z.string().trim().url().or(z.literal("")).optional(),
});

export const siteSettingsSchema = z.object({
  siteTitle: z.string().trim().min(1, "Site title is required").max(120),
  tagline: z.string().trim().min(1, "Tagline is required").max(240),
  aboutText: z.string().trim().max(10000),
  contactEmail: z.string().trim().email("Must be a valid email").or(z.literal("")),
  heroPhotoId: z.string().uuid().nullable().optional(),
  socialLinks: socialLinksSchema,
});

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
