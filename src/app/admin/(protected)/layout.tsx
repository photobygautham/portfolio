import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "@/server/auth";
import { requireAdminPage } from "@/server/auth-guard";
import { Button } from "@/components/ui/button";

async function AdminShell({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-sm font-semibold tracking-tight">
              Portfolio Admin
            </Link>
            <nav
              aria-label="Admin navigation"
              className="flex flex-wrap items-center gap-4 text-sm"
            >
              <Link
                href="/admin"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Dashboard
              </Link>
              <Link
                href="/admin/upload"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Upload
              </Link>
              <Link
                href="/admin/photos"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Photos
              </Link>
              <Link
                href="/admin/albums"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Albums
              </Link>
              <Link
                href="/admin/settings"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Settings
              </Link>
              <Link
                href="/"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                View Site
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {session.user?.email}
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/admin/login" });
              }}
            >
              <Button variant="outline" size="sm" type="submit">
                <LogOut className="mr-1.5 h-3.5 w-3.5" />
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}

export default function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
