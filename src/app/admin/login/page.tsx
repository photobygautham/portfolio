import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Lock } from "lucide-react";
import { auth, signIn } from "@/server/auth";
import { isAdminEmail } from "@/server/auth-guard";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LoginPageProps {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied:
    "Access denied. This account is not authorized to access the admin panel.",
  Configuration:
    "Authentication configuration error. Check server environment variables.",
  Default: "Unable to sign in. Please try again.",
};

async function LoginContent({ searchParams }: LoginPageProps) {
  await connection();
  const session = await auth();
  if (session?.user && isAdminEmail(session.user.email)) {
    redirect("/admin");
  }

  const params = await searchParams;
  const errorKey = params.error;
  const errorMessage = errorKey
    ? (ERROR_MESSAGES[errorKey] ?? ERROR_MESSAGES.Default)
    : null;
  const redirectTo =
    params.callbackUrl && params.callbackUrl.startsWith("/admin")
      ? params.callbackUrl
      : "/admin";

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="space-y-1 text-center">
        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-muted">
          <Lock className="h-4 w-4 text-muted-foreground" />
        </div>
        <CardTitle className="text-xl">Admin Sign In</CardTitle>
        <CardDescription>
          Sign in with your authorized GitHub account to manage your portfolio.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo });
          }}
        >
          <Button type="submit" className="w-full">
            Continue with GitHub
          </Button>
        </form>
        <div className="text-center">
          <Link
            href="/"
            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            Back to portfolio
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminLoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Suspense
        fallback={
          <div className="h-64 w-full max-w-sm animate-pulse rounded-xl bg-muted" />
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
