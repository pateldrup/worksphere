export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Project, Task, Deliverable, Payment, Activity, Comment } from "@/models";
import { updateProjectSchema } from "@/validators";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { logActivity } from "@/lib/activity";

import { getProjectFinancials } from "@/lib/project-utils";

// GET /api/projects/[id] - Get project details with client info & task summary
export async function GET(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Project ID format", 400);
    }

    const project = await Project.findById(id)
      .populate("client", "name companyName email phone contactDetails")
      .lean();

    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const [totalTasks, completedTasks, deliverablesCount, financials, payments] = await Promise.all([
      Task.countDocuments({ project: id }),
      Task.countDocuments({ project: id, status: "Completed" }),
      Deliverable.countDocuments({ project: id }),
      getProjectFinancials(id),
      Payment.find({ project: id }).sort({ date: -1 }).lean(),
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

// PUT /api/projects/[id] - Update project details
export async function PUT(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Project ID format", 400);
    }

    const body = await request.json();
    const validatedData = updateProjectSchema.parse(body);

    const updatedProject = await Project.findByIdAndUpdate(id, validatedData, {
      new: true,
      runValidators: true,
    }).populate("client", "name companyName email");

    if (!updatedProject) {
      return errorResponse("Project not found", 404);
    }

    const changeDescription = validatedData.status
      ? `Project status updated to ${updatedProject.status}`
      : `Project details updated`;
    await logActivity(id, "project", changeDescription);

    return successResponse(updatedProject);
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/projects/[id] - Cascade delete project, its tasks, deliverables, and associated payments
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Project ID format", 400);
    }

    const project = await Project.findById(id);
    if (!project) {
      return errorResponse("Project not found", 404);
    }

    await Promise.all([
      Task.deleteMany({ project: id }),
      Deliverable.deleteMany({ project: id }),
      Payment.deleteMany({ project: id }),
      Activity.deleteMany({ project: id }),
      Comment.deleteMany({ project: id }),
      Project.findByIdAndDelete(id),
    ]);

    return successResponse({
      message: "Project and all associated tasks, deliverables, and payments deleted",
      deletedProjectId: id,
    });
  } catch (error) {
    return handleError(error);
  }
}
