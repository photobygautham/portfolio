import { Suspense } from "react";
import { count } from "drizzle-orm";
import { getDb } from "@/db";
import { albums, photos, tags } from "@/db/schema";
import { requireAdminPage } from "@/server/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function DashboardStats() {
  await requireAdminPage();
  const db = getDb();

  const [[photoCount], [albumCount], [tagCount]] = await Promise.all([
    db.select({ value: count() }).from(photos),
    db.select({ value: count() }).from(albums),
    db.select({ value: count() }).from(tags),
  ]);

  const stats = [
    { label: "Photos", value: photoCount?.value ?? 0 },
    { label: "Albums", value: albumCount?.value ?? 0 },
    { label: "Tags", value: tagCount?.value ?? 0 },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tracking-tight">{stat.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Manage photos, albums, and portfolio settings.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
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

