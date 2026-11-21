export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Task, Project } from "@/models";
import { updateTaskSchema } from "@/validators";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { recalculateProjectProgress } from "@/lib/projectStats";
import { logActivity } from "@/lib/activity";

// GET /api/tasks/[taskId] - Get a single task
export async function GET(request, { params }) {
  try {
    await connectDB();
    const { taskId } = await params;

    if (!isValidObjectId(taskId)) {
      return errorResponse("Invalid Task ID format", 400);
    }

    const task = await Task.findById(taskId).populate("project", "title").lean();
    if (!task) {
      return errorResponse("Task not found", 404);
    }

    return successResponse(task);
  } catch (error) {
    return handleError(error);
  }
}

// PUT /api/tasks/[taskId] - Update a task (status change, editing fields, completion timestamp)
export async function PUT(request, { params }) {
  try {
    await connectDB();
    const { taskId } = await params;

    if (!isValidObjectId(taskId)) {
      return errorResponse("Invalid Task ID format", 400);
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return errorResponse("Task not found", 404);
    }

    const body = await request.json();
    const validatedData = updateTaskSchema.parse(body);

    // Business Logic: Task deadline cannot be before project startDate (400 error)
    if (validatedData.deadline) {
      const parentProject = await Project.findById(task.project).select("startDate").lean();
      if (parentProject?.startDate && new Date(validatedData.deadline) < new Date(parentProject.startDate)) {
        return errorResponse("Task deadline cannot be before project start date", 400);
      }
    }

    // Business Logic: When status becomes Completed set completedAt = now. When moved back, clear completedAt.
    if (validatedData.status) {
      if (validatedData.status === "Completed" && task.status !== "Completed") {
        validatedData.completedAt = new Date();
      } else if (validatedData.status !== "Completed" && task.status === "Completed") {
        validatedData.completedAt = null;
      }
    }

    const updatedTask = await Task.findByIdAndUpdate(taskId, validatedData, {
      new: true,
      runValidators: true,
    });

    // Recalculate parent project progress using reusable function from src/lib/projectStats.js
    const projectProgress = await recalculateProjectProgress(task.project);

    // Log activity
    const message =
      validatedData.status && validatedData.status !== task.status
        ? `${task.type || "Task"} "${updatedTask.title}" moved to ${updatedTask.status}`
        : `${task.type || "Task"} "${updatedTask.title}" updated`;
    await logActivity(task.project, "task", message);

    const now = new Date();
    const isOverdue = Boolean(
      updatedTask.deadline &&
        new Date(updatedTask.deadline) < now &&
        updatedTask.status !== "Completed"
    );

    return successResponse({
      task: {
        ...updatedTask.toObject(),
        isOverdue,
      },
      projectProgress,
    });
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/tasks/[taskId] - Delete task and update project progress
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const { taskId } = await params;

    if (!isValidObjectId(taskId)) {
      return errorResponse("Invalid Task ID format", 400);
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return errorResponse("Task not found", 404);
    }

    const projectId = task.project;

    await Task.findByIdAndDelete(taskId);

    // Recalculate parent project progress using reusable function from src/lib/projectStats.js
    const projectProgress = await recalculateProjectProgress(projectId);

    return successResponse({
      message: "Task successfully deleted",
      deletedTaskId: taskId,
      projectId,
      projectProgress,
    });
  } catch (error) {
    return handleError(error);
  }
}
