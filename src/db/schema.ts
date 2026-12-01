import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export interface SocialLinks {
  instagram?: string;
  github?: string;
  x?: string;
  threads?: string;
  flickr?: string;
  website?: string;
}

export const photos = pgTable(
  "photos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: text("public_id").notNull().unique(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    blurDataUrl: text("blur_data_url").notNull(),
    title: text("title").notNull(),
    caption: text("caption"),
    altText: text("alt_text").notNull(),
    featured: boolean("featured").notNull().default(false),
    featuredPosition: integer("featured_position").notNull().default(0),
    published: boolean("published").notNull().default(false),
    position: integer("position").notNull().default(0),
    takenAt: timestamp("taken_at", { withTimezone: true }),
    cameraMake: text("camera_make"),
    cameraModel: text("camera_model"),
    lensModel: text("lens_model"),
    focalLength: text("focal_length"),
    aperture: text("aperture"),
    shutterSpeed: text("shutter_speed"),
    iso: integer("iso"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("photos_published_position_idx").on(
      table.published,
      table.position,
      table.createdAt
    ),
    index("photos_featured_published_idx").on(
      table.featured,
      table.published,
      table.featuredPosition
    ),
    index("photos_taken_at_idx").on(table.takenAt),
  ]
);

export const albums = pgTable(
  "albums",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description"),
    coverPhotoId: uuid("cover_photo_id").references(() => photos.id, {
      onDelete: "set null",
    }),
    published: boolean("published").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("albums_published_position_idx").on(table.published, table.position)]
);

export const albumPhotos = pgTable(
  "album_photos",
  {
    albumId: uuid("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    photoId: uuid("photo_id")
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.albumId, table.photoId] }),
    index("album_photos_album_position_idx").on(table.albumId, table.position),
    index("album_photos_photo_idx").on(table.photoId),
  ]
);

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("tags_name_idx").on(table.name)]
);

export const photoTags = pgTable(
  "photo_tags",
  {
    photoId: uuid("photo_id")
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.photoId, table.tagId] }),
    index("photo_tags_tag_idx").on(table.tagId),
  ]
);

export const siteSettings = pgTable(
  "site_settings",
  {
    id: integer("id").primaryKey().default(1),
    siteTitle: text("site_title").notNull().default("Photography Portfolio"),
    tabTitle: text("tab_title").notNull().default("Photography Portfolio"),
    navTitle: text("nav_title").notNull().default("Photography Portfolio"),
    tagline: text("tagline").notNull().default("Light, shadow, and quiet moments."),
    aboutText: text("about_text").notNull().default(""),
    contactEmail: text("contact_email").notNull().default(""),
    logoUrl: text("logo_url"),
    faviconUrl: text("favicon_url"),
    heroPhotoId: uuid("hero_photo_id").references(() => photos.id, {
      onDelete: "set null",
    }),
    heroPhotoIds: jsonb("hero_photo_ids").$type<string[]>().notNull().default([]),
    showPhotoTitles: boolean("show_photo_titles").notNull().default(true),
    navTitleFontName: text("nav_title_font_name"),
    navTitleFontUrl: text("nav_title_font_url"),
    heroTitleFontName: text("hero_title_font_name"),
    heroTitleFontUrl: text("hero_title_font_url"),
    socialLinks: jsonb("social_links").$type<SocialLinks>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [check("site_settings_single_row", sql`${table.id} = 1`)]
);

export const photosRelations = relations(photos, ({ many }) => ({
  albumPhotos: many(albumPhotos),
  photoTags: many(photoTags),
}));

export const albumsRelations = relations(albums, ({ one, many }) => ({
  coverPhoto: one(photos, {
    fields: [albums.coverPhotoId],
    references: [photos.id],
  }),
  albumPhotos: many(albumPhotos),
}));

export const albumPhotosRelations = relations(albumPhotos, ({ one }) => ({
  album: one(albums, {
    fields: [albumPhotos.albumId],
    references: [albums.id],
  }),
  photo: one(photos, {
    fields: [albumPhotos.photoId],
    references: [photos.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  photoTags: many(photoTags),
}));

export const photoTagsRelations = relations(photoTags, ({ one }) => ({
  photo: one(photos, {
    fields: [photoTags.photoId],
    references: [photos.id],
  }),
  tag: one(tags, {
    fields: [photoTags.tagId],
    references: [tags.id],
  }),
}));

export const siteSettingsRelations = relations(siteSettings, ({ one }) => ({
  heroPhoto: one(photos, {
    fields: [siteSettings.heroPhotoId],
    references: [photos.id],
  }),
}));

export type Photo = typeof photos.$inferSelect;
export type NewPhoto = typeof photos.$inferInsert;
export type Album = typeof albums.$inferSelect;
export type NewAlbum = typeof albums.$inferInsert;
export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
export type SiteSettings = typeof siteSettings.$inferSelect;
