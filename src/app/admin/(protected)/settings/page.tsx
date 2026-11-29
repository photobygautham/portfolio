import { Suspense } from "react";
import { asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { photos } from "@/db/schema";
import { requireAdminPage } from "@/server/auth-guard";
import { getOrCreateSiteSettings } from "@/server/settings";
import { SettingsForm } from "@/components/admin/settings-form";

async function SettingsContent() {
  await requireAdminPage();
  const db = getDb();

  const [settings, photoList] = await Promise.all([
    getOrCreateSiteSettings(),
    db
      .select({
        id: photos.id,
        title: photos.title,
        publicId: photos.publicId,
        blurDataUrl: photos.blurDataUrl,
        published: photos.published,
      })
      .from(photos)
      .orderBy(asc(photos.position), desc(photos.createdAt)),
  ]);

  return <SettingsForm settings={settings} photos={photoList} />;
}

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Site Settings</h1>
        <p className="text-sm text-muted-foreground">
          Update portfolio title, tagline, hero photograph, About copy, and social links.
        </p>
      </div>
      <Suspense
        fallback={<div className="h-96 w-full animate-pulse rounded-xl bg-muted" />}
      >
        <SettingsContent />
      </Suspense>
    </div>
  );
}
