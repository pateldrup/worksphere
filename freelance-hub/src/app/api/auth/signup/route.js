export const dynamic = "force-dynamic";

import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import { User } from "@/models";
import { signupSchema } from "@/validators";
import { AUTH_COOKIE_NAME, getAuthCookieOptions, signAuthToken } from "@/lib/auth";
import { successResponse, errorResponse, handleError } from "@/lib/api";

// POST /api/auth/signup - Register a new user account
export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const validatedData = signupSchema.parse(body);

    const existingUser = await User.findOne({ email: validatedData.email }).select("_id").lean();
    if (existingUser) {
      return errorResponse("An account with this email address already exists", 409, {
        field: "email",
        value: validatedData.email,
      });
    }

    const passwordHash = await bcrypt.hash(validatedData.password, 12);

    const createdUser = await User.create({
      name: validatedData.name,
      email: validatedData.email,
      passwordHash,
    });

    const userPayload = {
      _id: createdUser._id,
      name: createdUser.name,
      email: createdUser.email,
      createdAt: createdUser.createdAt,
      updatedAt: createdUser.updatedAt,
    };

    const token = await signAuthToken({
      userId: createdUser._id.toString(),
      email: createdUser.email,
      name: createdUser.name,
    });

    const response = successResponse({ user: userPayload }, 201);
    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return response;
  } catch (error) {
    return handleError(error);
  }
}
