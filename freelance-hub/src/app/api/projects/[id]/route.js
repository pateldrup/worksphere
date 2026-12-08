export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Project, Client, Task, Deliverable, Payment, Activity, Comment } from "@/models";
import { updateProjectSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { getProjectFinancials } from "@/lib/project-utils";

// GET /api/projects/[id] - Get project details with client info & task summary (user-scoped)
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

    const project = await Project.findOne({ _id: id, user: user._id })
      .populate("client", "name companyName email phone contactDetails")
      .lean();

    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const [totalTasks, completedTasks, deliverablesCount, financials, payments] = await Promise.all([
      Task.countDocuments({ project: id, user: user._id }),
      Task.countDocuments({ project: id, user: user._id, status: "Completed" }),
      Deliverable.countDocuments({ project: id, user: user._id }),
      getProjectFinancials(id, user._id),
      Payment.find({ project: id, user: user._id }).sort({ date: -1 }).lean(),
    ]);

    return successResponse({
      project: {
        ...project,
        totalPaid: financials.totalPaid ?? financials.paidAmount,
        paidAmount: financials.paidAmount,
        outstanding: financials.outstanding,
        paymentStatus: financials.paymentStatus,
        paymentProgress: financials.paymentProgress,
      },
      tasksSummary: {
        total: totalTasks,
        completed: completedTasks,
        pending: totalTasks - completedTasks,
      },
      deliverablesCount,
      paymentsSummary: {
        paidAmount: financials.paidAmount,
        outstanding: financials.outstanding,
        paymentStatus: financials.paymentStatus,
        paymentProgress: financials.paymentProgress,
        totalPaid: financials.paidAmount,
        balanceRemaining: financials.outstanding,
        paymentsCount: payments.length,
      },
      financials,
    });
  } catch (error) {
    return handleError(error);
  }
}

// PUT /api/projects/[id] - Update project details (user-scoped)
export async function PUT(request, { params }) {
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

    const body = await request.json();
    const validatedData = updateProjectSchema.parse(body);

    if (validatedData.client) {
      const clientExists = await Client.exists({
        _id: validatedData.client,
        user: user._id,
      });
      if (!clientExists) {
        return errorResponse("The specified client does not exist", 404);
      }
    }

    const updatedProject = await Project.findOneAndUpdate(
      { _id: id, user: user._id },
      validatedData,
      {
        new: true,
        runValidators: true,
      }
    ).populate("client", "name companyName email");

    if (!updatedProject) {
      return errorResponse("Project not found", 404);
    }

    const changeDescription = validatedData.status
      ? `Project status updated to ${updatedProject.status}`
      : `Project details updated`;
    await logActivity(id, "project", changeDescription, user._id);

    return successResponse(updatedProject);
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/projects/[id] - Cascade delete user's project, its tasks, deliverables, and payments
export async function DELETE(request, { params }) {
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

    await Promise.all([
      Task.deleteMany({ project: id, user: user._id }),
      Deliverable.deleteMany({ project: id, user: user._id }),
      Payment.deleteMany({ project: id, user: user._id }),
      Activity.deleteMany({ project: id }),
      Comment.deleteMany({ project: id }),
      Project.findOneAndDelete({ _id: id, user: user._id }),
    ]);

    return successResponse({
      message: "Project and all associated tasks, deliverables, and payments deleted",
      deletedProjectId: id,
    });
  } catch (error) {
    return handleError(error);
  }
}
