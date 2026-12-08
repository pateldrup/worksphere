export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Task, Project } from "@/models";
import { createTaskSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { recalculateProjectProgress } from "@/lib/projectStats";
import { logActivity } from "@/lib/activity";

// GET /api/projects/[id]/tasks - Get all tasks and milestones for a project, sorted by deadline (user-scoped)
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
      .select("_id title progress startDate")
      .lean();
    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const now = new Date();

    const tasks = await Task.find({ project: id, user: user._id })
      .sort({ deadline: 1, createdAt: -1 })
      .lean();

    const enrichedTasks = tasks.map((t) => ({
      ...t,
      isOverdue: Boolean(t.deadline && new Date(t.deadline) < now && t.status !== "Completed"),
    }));

    const total = enrichedTasks.length;
    const completed = enrichedTasks.filter((t) => t.status === "Completed").length;
    const overdue = enrichedTasks.filter((t) => t.isOverdue).length;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

    return successResponse({
      project: {
        _id: project._id,
        title: project.title,
        startDate: project.startDate,
        progress: project.progress ?? progress,
      },
      tasks: enrichedTasks,
      stats: {
        total,
        completed,
        pending: total - completed,
        overdue,
        milestones: enrichedTasks.filter((t) => t.type === "Milestone").length,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

// POST /api/projects/[id]/tasks - Create a new task or milestone inside a user's project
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

    const validatedData = createTaskSchema.parse(payload);

    // Business Logic: Task deadline cannot be before project startDate (400 error)
    if (project.startDate && validatedData.deadline) {
      if (new Date(validatedData.deadline) < new Date(project.startDate)) {
        return errorResponse("Task deadline cannot be before project start date", 400);
      }
    }

    // Business Logic: When status becomes Completed set completedAt = now. When moved back, clear completedAt.
    if (validatedData.status === "Completed") {
      validatedData.completedAt = new Date();
    } else {
      validatedData.completedAt = null;
    }

    const task = await Task.create({
      ...validatedData,
      user: user._id,
    });

    // Recalculate project progress using reusable function from src/lib/projectStats.js
    const updatedProgress = await recalculateProjectProgress(id, user._id);

    // Log activity
    await logActivity(
      id,
      "task",
      `${task.type || "Task"} "${task.title}" created (${task.status})`,
      user._id
    );

    const now = new Date();
    const isOverdue = Boolean(
      task.deadline && new Date(task.deadline) < now && task.status !== "Completed"
    );

    return successResponse(
      {
        task: {
          ...task.toObject(),
          isOverdue,
        },
        projectProgress: updatedProgress,
      },
      201
    );
  } catch (error) {
    return handleError(error);
  }
}
