import { SignJWT, jwtVerify } from "jose";

export const AUTH_COOKIE_NAME = "token";
const TOKEN_EXPIRATION = "7d";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * Returns the encoded HS256 secret key from process.env.AUTH_SECRET.
 * Throws a clear error if AUTH_SECRET is not configured.
 */
function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("Please define the AUTH_SECRET environment variable");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a session JWT using HS256 with 7-day expiry.
 * @param {{ userId: string, email: string, name: string }} payload
 * @returns {Promise<string>}
 */
export async function signAuthToken(payload) {
  return new SignJWT({
    userId: String(payload.userId),
    email: payload.email,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRATION)
    .sign(getSecretKey());
}

/**
 * Verifies a JWT token and returns its payload or null if invalid/expired.
 * Edge/Proxy safe (no Mongoose or Node-only dependencies).
 * @param {string | undefined | null} token
 * @returns {Promise<{ userId: string, email: string, name: string } | null>}
 */
export async function verifyAuthToken(token) {
  if (!token || typeof token !== "string") {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });

    if (!payload?.userId || !OBJECT_ID_REGEX.test(String(payload.userId))) {
      return null;
    }

    return {
      userId: String(payload.userId),
      email: typeof payload.email === "string" ? payload.email : "",
      name: typeof payload.name === "string" ? payload.name : "",
    };
  } catch {
    return null;
  }
}

/**
 * Standard cookie configuration for the auth session token.
 */
export function getAuthCookieOptions(maxAge = COOKIE_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}
