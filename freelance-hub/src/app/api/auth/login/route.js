export const dynamic = "force-dynamic";

import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import { User } from "@/models";
import { loginSchema } from "@/validators";
import { AUTH_COOKIE_NAME, getAuthCookieOptions, signAuthToken } from "@/lib/auth";
import { successResponse, errorResponse, handleError } from "@/lib/api";

// POST /api/auth/login - Authenticate user and set httpOnly JWT cookie
export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const validatedData = loginSchema.parse(body);

    const user = await User.findOne({ email: validatedData.email }).select("+passwordHash");
    if (!user) {
      return errorResponse("Invalid email or password", 401);
    }

    const passwordMatches = await bcrypt.compare(validatedData.password, user.passwordHash);
    if (!passwordMatches) {
      return errorResponse("Invalid email or password", 401);
    }

    const token = await signAuthToken({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
    });

    const safeUser = {
      _id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    const response = successResponse({ user: safeUser }, 200);
    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return response;
  } catch (error) {
    return handleError(error);
  }
}
