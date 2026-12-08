export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Comment, Project } from "@/models";
import { createCommentSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { logActivity } from "@/lib/activity";

// GET /api/projects/[id]/comments - List all comments on a user's project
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

    const comments = await Comment.find({ project: id })
      .sort({ createdAt: -1 })
      .lean();

    return successResponse({
      comments,
      total: comments.length,
    });
  } catch (error) {
    return handleError(error);
  }
}

// POST /api/projects/[id]/comments - Add a new comment to a user's project
export async function POST(request, { params }) {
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

    const body = await request.json();
    const validatedData = createCommentSchema.parse(body);

    const comment = await Comment.create({
      user: user._id,
      project: id,
      content: validatedData.content,
      author: validatedData.author || user.name || "Freelancer",
    });

    // Automatically log this as an activity on the project
    await logActivity(
      id,
      "comment",
      `New note/comment added by ${comment.author}`,
      user._id
    );

    return successResponse(comment, 201);
  } catch (error) {
    return handleError(error);
  }
}
