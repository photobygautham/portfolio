import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-24 text-center">
      <div className="max-w-lg space-y-6">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Photography Portfolio
        </p>
        <h1 className="text-3xl font-light tracking-tight sm:text-4xl">
          Light, shadow, and quiet moments.
        </h1>
        <p className="text-sm text-muted-foreground">
          Foundation scaffold, database schema, and admin authentication are ready.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/admin"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Admin Panel
          </Link>
        </div>
      </div>
    </main>
  );
}
