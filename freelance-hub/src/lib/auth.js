import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import User from "@/models/User";
import {
  AUTH_COOKIE_NAME,
  signAuthToken,
  verifyAuthToken,
  getAuthCookieOptions,
} from "@/lib/jwt";

export { AUTH_COOKIE_NAME, signAuthToken, verifyAuthToken, getAuthCookieOptions };

/**
 * Resolves the currently authenticated user from the request cookie.
 * Always strips passwordHash. Returns null if unauthenticated or user does not exist.
 *
 * @param {Request | import("next/server").NextRequest} [request]
 * @returns {Promise<{ _id: any, name: string, email: string, createdAt?: Date, updatedAt?: Date } | null>}
 */
export async function getCurrentUser(request) {
  let token = null;

  if (request?.cookies && typeof request.cookies.get === "function") {
    token = request.cookies.get(AUTH_COOKIE_NAME)?.value || null;
  } else if (request?.headers) {
    const cookieHeader = request.headers.get("cookie") || "";
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${AUTH_COOKIE_NAME}=([^;]+)`));
    if (match?.[1]) {
      token = decodeURIComponent(match[1]);
    }
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(AUTH_COOKIE_NAME)?.value || null;
  }

  const payload = await verifyAuthToken(token);
  if (!payload) {
    return null;
  }

  await connectDB();
  const user = await User.findById(payload.userId).select("-passwordHash").lean();
  return user || null;
}
