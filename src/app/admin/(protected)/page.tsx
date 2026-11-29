import { Suspense } from "react";
import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { FolderKanban, ImagePlus, Images, Settings } from "lucide-react";
import { getDb } from "@/db";
import { albums, photos, tags } from "@/db/schema";
import { requireAdminPage } from "@/server/auth-guard";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function DashboardStats() {
  await requireAdminPage();
  const db = getDb();

  const [
    [totalPhotos],
    [publishedPhotos],
    [featuredPhotos],
    [totalAlbums],
    [publishedAlbums],
    [tagCount],
  ] = await Promise.all([
    db.select({ value: count() }).from(photos),
    db.select({ value: count() }).from(photos).where(eq(photos.published, true)),
    db.select({ value: count() }).from(photos).where(eq(photos.featured, true)),
    db.select({ value: count() }).from(albums),
    db.select({ value: count() }).from(albums).where(eq(albums.published, true)),
    db.select({ value: count() }).from(tags),
  ]);

  const total = totalPhotos?.value ?? 0;
  const published = publishedPhotos?.value ?? 0;

  const stats = [
    {
      label: "Total Photos",
      value: total,
      detail: `${published} published · ${total - published} drafts`,
    },
    {
      label: "Featured Photos",
      value: featuredPhotos?.value ?? 0,
      detail: "Highlighted on home page",
    },
    {
      label: "Albums",
      value: totalAlbums?.value ?? 0,
      detail: `${publishedAlbums?.value ?? 0} published`,
    },
    {
      label: "Tags",
      value: tagCount?.value ?? 0,
      detail: "Gallery filter categories",
    },
  ];

  const actions = [
    {
      href: "/admin/upload",
      title: "Upload Photos",
      description: "Downscale, extract EXIF, and upload to Cloudinary.",
      icon: ImagePlus,
    },
    {
      href: "/admin/photos",
      title: "Manage Photos",
      description: "Edit metadata, tags, visibility, and gallery order.",
      icon: Images,
    },
    {
      href: "/admin/albums",
      title: "Manage Albums",
      description: "Create collections, choose covers, and reorder photos.",
      icon: FolderKanban,
    },
    {
      href: "/admin/settings",
      title: "Site Settings",
      description: "Update title, hero photo, About text, and social links.",
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <p className="text-3xl font-semibold tracking-tight">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Card key={action.href}>
              <CardContent className="flex items-center justify-between gap-4 pt-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <h2 className="text-sm font-medium">{action.title}</h2>
                  </div>
                  <p className="text-xs text-muted-foreground">{action.description}</p>
                </div>
                <Link
                  href={action.href}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Open
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of your photography portfolio.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        }
      >
        <DashboardStats />
      </Suspense>
    </div>
  );
}
