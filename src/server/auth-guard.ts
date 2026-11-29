import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import { getServerEnv } from "@/env";
import { auth } from "@/server/auth";

export class UnauthorizedError extends Error {
  readonly status = 401;

  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) {
    return false;
  }
  const adminEmail = getServerEnv().ADMIN_EMAIL.trim().toLowerCase();
  return Boolean(adminEmail && email.trim().toLowerCase() === adminEmail);
}

/**
 * Verifies an active session AND confirms the email matches ADMIN_EMAIL.
 * Use in every admin API route handler and Server Action.
 */
export async function requireAdmin(): Promise<Session> {
  const session = await auth();
  if (!session?.user || !isAdminEmail(session.user.email)) {
    throw new UnauthorizedError("Admin authentication required");
  }
  return session;
}

/**
 * Verifies an active admin session in Server Components/Layouts and redirects
 * to /admin/login if missing or unauthorized.
 */
export async function requireAdminPage(): Promise<Session> {
  const session = await auth();
  if (!session?.user || !isAdminEmail(session.user.email)) {
    redirect("/admin/login");
  }
  return session;
}

