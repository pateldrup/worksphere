export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Deliverable } from "@/models";
import { updateDeliverableSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { logActivity } from "@/lib/activity";

// GET /api/deliverables/[deliverableId] - Get a single deliverable (user-scoped)
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { deliverableId } = await params;

    if (!isValidObjectId(deliverableId)) {
      return errorResponse("Invalid Deliverable ID format", 400);
    }

    const deliverable = await Deliverable.findOne({
      _id: deliverableId,
      user: user._id,
    })
      .populate("project", "title")
      .lean();
    if (!deliverable) {
      return errorResponse("Deliverable not found", 404);
    }

    return successResponse(deliverable);
  } catch (error) {
    return handleError(error);
  }
}

// PUT /api/deliverables/[deliverableId] - Update deliverable or change status with history tracking (user-scoped)
export async function PUT(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { deliverableId } = await params;

    if (!isValidObjectId(deliverableId)) {
      return errorResponse("Invalid Deliverable ID format", 400);
    }

    const deliverable = await Deliverable.findOne({
      _id: deliverableId,
      user: user._id,
    });
    if (!deliverable) {
      return errorResponse("Deliverable not found", 404);
    }

    const body = await request.json();
    const validatedData = updateDeliverableSchema.parse(body);

    const statusChanged =
      validatedData.status && validatedData.status !== deliverable.status;
    const noteProvided = Boolean(validatedData.note !== undefined && validatedData.note !== null);

    // Whenever status changes (or a status note is provided), push an entry to history
    if (statusChanged || (noteProvided && validatedData.status)) {
      const newStatus = validatedData.status || deliverable.status;
      const historyEntry = {
        status: newStatus,
        note: validatedData.note?.trim() || "",
        changedAt: new Date(),
      };

      const existingHistory = Array.isArray(deliverable.history) ? deliverable.history : [];
      validatedData.history = [...existingHistory, historyEntry];
    } else if (!validatedData.history) {
      delete validatedData.history;
    }

    // When status becomes Submitted and submissionDate is empty, set it to today
    if (
      validatedData.status === "Submitted" &&
      !deliverable.submissionDate &&
      !validatedData.submissionDate
    ) {
      validatedData.submissionDate = new Date();
    }

    delete validatedData.note;

    const updatedDeliverable = await Deliverable.findOneAndUpdate(
      { _id: deliverableId, user: user._id },
      validatedData,
      {
        new: true,
        runValidators: true,
      }
    );

    const message =
      validatedData.status && validatedData.status !== deliverable.status
        ? `Deliverable "${updatedDeliverable.title}" status changed to ${updatedDeliverable.status}`
        : `Deliverable "${updatedDeliverable.title}" updated`;
    await logActivity(deliverable.project, "deliverable", message, user._id);

    return successResponse(updatedDeliverable);
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/deliverables/[deliverableId] - Delete deliverable (user-scoped)
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { deliverableId } = await params;

    if (!isValidObjectId(deliverableId)) {
      return errorResponse("Invalid Deliverable ID format", 400);
    }

    const deliverable = await Deliverable.findOne({
      _id: deliverableId,
      user: user._id,
    });
    if (!deliverable) {
      return errorResponse("Deliverable not found", 404);
    }

    await Deliverable.findOneAndDelete({ _id: deliverableId, user: user._id });

    await logActivity(
      deliverable.project,
      "deliverable",
      `Deliverable "${deliverable.title}" deleted`,
      user._id
    );

    return successResponse({
      message: "Deliverable successfully deleted",
      deletedDeliverableId: deliverableId,
    });
  } catch (error) {
    return handleError(error);
  }
}
