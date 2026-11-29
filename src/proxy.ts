import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { getServerEnv } from "@/env";
import { auth } from "@/server/auth";

const authMiddlewarePromise = Promise.resolve(
  auth((req) => {
    const { pathname } = req.nextUrl;

    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const isAdminRoute = pathname.startsWith("/admin");
    const isAdminApi = pathname.startsWith("/api/admin");

    if (!isAdminRoute && !isAdminApi) {
      return NextResponse.next();
    }

    const userEmail = req.auth?.user?.email?.trim().toLowerCase();
    const adminEmail = getServerEnv().ADMIN_EMAIL.trim().toLowerCase();
    const isAuthorized = Boolean(userEmail && adminEmail && userEmail === adminEmail);

    if (!isAuthorized) {
      if (isAdminApi) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/admin/login", req.nextUrl.origin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  })
);

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const middleware = await authMiddlewarePromise;
  if (typeof middleware !== "function") {
    throw new Error("Expected auth() middleware wrapper to resolve to a function");
  }
  const handler = middleware as unknown as (
    req: NextRequest,
    ev: NextFetchEvent
  ) => Promise<Response>;
  return handler(request, event);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
