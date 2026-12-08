export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Client } from "@/models";
import { createClientSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, escapeRegex } from "@/lib/api";

// GET /api/clients - Search, filter, and paginate current user's clients
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;

    const filter = { user: user._id };
    if (search) {
      const sanitized = escapeRegex(search);
      const regex = new RegExp(sanitized, "i");
      filter.$or = [
        { name: regex },
        { email: regex },
        { companyName: regex },
      ];
    }

    const [clients, total] = await Promise.all([
      Client.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Client.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return successResponse({
      clients,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

// POST /api/clients - Create a new client scoped to current user
export async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const body = await request.json();
    const validatedData = createClientSchema.parse(body);

    // Verify email uniqueness within current user's clients
    const existingClient = await Client.findOne({
      user: user._id,
      email: validatedData.email.toLowerCase(),
    });

    if (existingClient) {
      return errorResponse("A client with this email address already exists", 409, {
        field: "email",
        value: validatedData.email,
      });
    }

    const client = await Client.create({
      ...validatedData,
      user: user._id,
    });

    return successResponse(client, 201);
  } catch (error) {
    return handleError(error);
  }
}
