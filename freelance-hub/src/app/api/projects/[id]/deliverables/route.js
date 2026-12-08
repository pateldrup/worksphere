export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Deliverable, Project } from "@/models";
import { createDeliverableSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { logActivity } from "@/lib/activity";

// GET /api/projects/[id]/deliverables - Fetch all deliverables for a user's project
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

    const project = await Project.findOne({ _id: id, user: user._id }).select("_id");
    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const deliverables = await Deliverable.find({ project: id, user: user._id })
      .sort({ createdAt: -1 })
      .lean();

    return successResponse({
      deliverables,
      total: deliverables.length,
    });
  } catch (error) {
    return handleError(error);
  }
}

// POST /api/projects/[id]/deliverables - Create a new deliverable with external links only (user-scoped)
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

    const project = await Project.findOne({ _id: id, user: user._id });
    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const body = await request.json();
    const payload = {
      ...body,
      project: id,
    };

    const validatedData = createDeliverableSchema.parse(payload);

    // If status is Submitted and submissionDate is empty, set it to today
    if (validatedData.status === "Submitted" && !validatedData.submissionDate) {
      validatedData.submissionDate = new Date();
    }

    // Initialize history with initial entry
    const initialStatus = validatedData.status || "Pending";
    const initialHistory = [
      {
        status: initialStatus,
        note: validatedData.note?.trim() || "Created",
        changedAt: new Date(),
      },
    ];

    validatedData.history = initialHistory;
    delete validatedData.note;

    const deliverable = await Deliverable.create({
      ...validatedData,
      user: user._id,
    });

    await logActivity(
      id,
      "deliverable",
      `Deliverable "${deliverable.title}" created (${deliverable.status})`,
      user._id
    );

    return successResponse(deliverable, 201);
  } catch (error) {
    return handleError(error);
  }
}
