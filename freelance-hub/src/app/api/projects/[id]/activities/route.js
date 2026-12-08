export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Activity, Project } from "@/models";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";

// GET /api/projects/[id]/activities - Fetch chronological activity feed for a user's project
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Project ID format", 400);
    }

    const projectExists = await Project.exists({ _id: id, user: user._id });
    if (!projectExists) {
      return errorResponse("Project not found", 404);
    }

    const activities = await Activity.find({ project: id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return successResponse({
      activities,
      total: activities.length,
    });
  } catch (error) {
    return handleError(error);
  }
}
