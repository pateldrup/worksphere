export const dynamic = "force-dynamic";

import { AUTH_COOKIE_NAME, getAuthCookieOptions, getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError } from "@/lib/api";

// GET /api/auth/me - Return the currently authenticated user (without passwordHash)
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      const response = errorResponse("Unauthorized", 401);
      response.cookies.set(AUTH_COOKIE_NAME, "", getAuthCookieOptions(0));
      return response;
    }

    return successResponse({ user }, 200);
  } catch (error) {
    return handleError(error);
  }
}
