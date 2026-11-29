"use server";

import { eq } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/db";
import { siteSettings, type SocialLinks } from "@/db/schema";
import { siteSettingsSchema } from "@/lib/validation";
import { requireAdmin } from "@/server/auth-guard";
import { revalidatePortfolio } from "@/server/cache";
import { getOrCreateSiteSettings } from "@/server/settings";

export async function updateSiteSettingsAction(
  input: z.infer<typeof siteSettingsSchema>
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();

  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings" };
  }

  await getOrCreateSiteSettings();

  const cleanedSocials: SocialLinks = {};
  for (const [key, value] of Object.entries(parsed.data.socialLinks)) {
    if (value && value.trim().length > 0) {
      cleanedSocials[key as keyof SocialLinks] = value.trim();
    }
  }

  const db = getDb();
  await db
    .update(siteSettings)
    .set({
      siteTitle: parsed.data.siteTitle,
      tagline: parsed.data.tagline,
      aboutText: parsed.data.aboutText,
      contactEmail: parsed.data.contactEmail,
      heroPhotoId: parsed.data.heroPhotoId ?? null,
      socialLinks: cleanedSocials,
    })
    .where(eq(siteSettings.id, 1));

  revalidatePortfolio();
  return { ok: true };
}
