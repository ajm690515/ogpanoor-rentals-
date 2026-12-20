import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Optional strict portal separation via PORTAL_MODE env var:
 * - "all" (default): Customer site at / and private admin portal at /admin (no public links).
 * - "customer": Serves ONLY customer routes; /admin and /api/admin return 404.
 * - "admin": Dedicated admin-only deployment; / redirects to /admin, customer routes return 404.
 */
export async function middleware(request: NextRequest) {
  const mode = process.env.PORTAL_MODE ?? "all";
  const pathname = request.nextUrl.pathname;
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname.startsWith("/api/admin/");
  const isAdminPath = isAdminPage || isAdminApi;

  if (mode === "customer" && isAdminPath) {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (mode === "admin") {
    if (pathname === "/") {
      const target = request.nextUrl.clone();
      target.pathname = "/admin";
      return NextResponse.redirect(target);
    }
    if (!isAdminPath) {
      return new NextResponse("Not Found", { status: 404 });
    }
  }

  // Only run SSR login redirect middleware on HTML /admin pages;
  // /api/admin/* routes return JSON 401/403 directly.
  if (isAdminPage) {
    return updateSession(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/cars",
    "/cars/:path*",
    "/booking/:path*",
    "/contact",
    "/admin",
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
