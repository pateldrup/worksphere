import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/jwt";

const AUTH_PAGES = ["/login", "/signup"];

/**
 * Route protection proxy (Next.js 16 replacement for middleware.js).
 * - Public API routes (/api/auth/* and /api/health) pass through.
 * - Protected /api/* routes return 401 JSON when unauthenticated.
 * - Logged-in users on /login or /signup are redirected to "/".
 * - Unauthenticated users on dashboard pages are redirected to "/login".
 */
export async function proxy(request) {
  const { pathname } = request.nextUrl;

  // Always allow public auth and health API routes
  if (pathname.startsWith("/api/auth/") || pathname === "/api/health") {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = await verifyAuthToken(token);

  // Protect API routes
  if (pathname.startsWith("/api/")) {
    if (!session) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
          error: "Unauthorized",
        },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // Redirect authenticated users away from /login and /signup
  if (AUTH_PAGES.includes(pathname)) {
    if (session) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // Redirect unauthenticated users from all other pages to /login
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
