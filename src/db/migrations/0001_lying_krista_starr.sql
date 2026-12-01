DROP INDEX "photos_featured_published_idx";--> statement-breakpoint
ALTER TABLE "photos" ADD COLUMN "featured_position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "tab_title" text DEFAULT 'Photography Portfolio' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "nav_title" text DEFAULT 'Photography Portfolio' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "logo_url" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "favicon_url" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "hero_photo_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "show_photo_titles" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "nav_title_font_name" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "nav_title_font_url" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "hero_title_font_name" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "hero_title_font_url" text;--> statement-breakpoint
CREATE INDEX "photos_featured_published_idx" ON "photos" USING btree ("featured","published","featured_position");