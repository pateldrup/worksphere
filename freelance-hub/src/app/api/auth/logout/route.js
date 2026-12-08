export const dynamic = "force-dynamic";

import { AUTH_COOKIE_NAME, getAuthCookieOptions } from "@/lib/auth";
import { successResponse, handleError } from "@/lib/api";

// POST /api/auth/logout - Clear authentication cookie
export async function POST() {
  try {
    const response = successResponse({ message: "Logged out successfully" }, 200);
    response.cookies.set(AUTH_COOKIE_NAME, "", getAuthCookieOptions(0));
    return response;
  } catch (error) {
    return handleError(error);
  }
}
