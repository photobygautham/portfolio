import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { siteSettings, type SiteSettings } from "@/db/schema";

export async function getOrCreateSiteSettings(): Promise<SiteSettings> {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);

  if (existing) {
    return existing;
  }

  const [created] = await db
    .insert(siteSettings)
    .values({
      id: 1,
      siteTitle: "Photography Portfolio",
      tagline: "Light, shadow, and quiet moments.",
      aboutText: "",
      contactEmail: "",
      socialLinks: {},
    })
    .onConflictDoNothing()
    .returning();

  if (created) {
    return created;
  }

  const [retried] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);

  if (!retried) {
    throw new Error("Failed to initialize site settings");
  }

  return retried;
}
