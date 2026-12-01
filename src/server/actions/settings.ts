"use server";

import { eq } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/db";
import { siteSettings, type SocialLinks } from "@/db/schema";
import { siteSettingsSchema } from "@/lib/validation";
import { requireAdmin } from "@/server/auth-guard";
import { revalidatePortfolio } from "@/server/cache";
import { getOrCreateSiteSettings } from "@/server/settings";

function cleanOptional(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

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

  const heroPhotoIds = Array.from(new Set(parsed.data.heroPhotoIds ?? []));
  const primaryHeroId = heroPhotoIds[0] ?? parsed.data.heroPhotoId ?? null;

  const db = getDb();
  await db
    .update(siteSettings)
    .set({
      siteTitle: parsed.data.siteTitle,
      tabTitle: parsed.data.tabTitle,
      navTitle: parsed.data.navTitle,
      tagline: parsed.data.tagline,
      aboutText: parsed.data.aboutText,
      contactEmail: parsed.data.contactEmail,
      logoUrl: cleanOptional(parsed.data.logoUrl),
      faviconUrl: cleanOptional(parsed.data.faviconUrl),
      heroPhotoId: primaryHeroId,
      heroPhotoIds,
      showPhotoTitles: parsed.data.showPhotoTitles,
      navTitleFontName: cleanOptional(parsed.data.navTitleFontName),
      navTitleFontUrl: cleanOptional(parsed.data.navTitleFontUrl),
      heroTitleFontName: cleanOptional(parsed.data.heroTitleFontName),
      heroTitleFontUrl: cleanOptional(parsed.data.heroTitleFontUrl),
      socialLinks: cleanedSocials,
    })
    .where(eq(siteSettings.id, 1));

  revalidatePortfolio();
  return { ok: true };
}
