export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Task } from "@/models";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId, escapeRegex } from "@/lib/api";

// GET /api/tasks - Global task directory scoped to current user
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") || "all"; // "all" | "upcoming" | "overdue"
    const status = searchParams.get("status");
    const project = searchParams.get("project");
    const search = searchParams.get("search")?.trim();

    // Pagination
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "50", 10)));
    const skip = (page - 1) * limit;

    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const query = { user: user._id };

    // Tab filters
    if (filter === "overdue") {
      query.deadline = { $lt: now };
      query.status = { $ne: "Completed" };
    } else if (filter === "upcoming") {
      query.deadline = { $gte: now, $lte: in7Days };
      query.status = { $ne: "Completed" };
    }

    // Explicit status filter
    if (status && ["To Do", "In Progress", "Completed"].includes(status)) {
      query.status = status;
    }

    // Project filter
    if (project) {
      if (!isValidObjectId(project)) {
        return errorResponse("Invalid Project ID format", 400);
      }
      query.project = project;
    }

    // Search query
    if (search) {
      const sanitized = escapeRegex(search);
      const regex = new RegExp(sanitized, "i");
      query.$or = [{ title: regex }, { description: regex }];
    }

    // Query tasks and populate project info
    const [tasks, totalMatching, totalAll, totalUpcoming, totalOverdue, totalCompleted] =
      await Promise.all([
        Task.find(query)
          .populate({
            path: "project",
            select: "title client progress status",
            populate: {
              path: "client",
              select: "name companyName",
            },
          })
          .sort({ deadline: 1, priority: -1, createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Task.countDocuments(query),
        Task.countDocuments({ user: user._id }),
        Task.countDocuments({
          user: user._id,
          deadline: { $gte: now, $lte: in7Days },
          status: { $ne: "Completed" },
        }),
        Task.countDocuments({
          user: user._id,
          deadline: { $lt: now },
          status: { $ne: "Completed" },
        }),
        Task.countDocuments({ user: user._id, status: "Completed" }),
      ]);

    // Map each task to include isOverdue boolean
    const enrichedTasks = tasks.map((t) => ({
      ...t,
      isOverdue: Boolean(t.deadline && new Date(t.deadline) < now && t.status !== "Completed"),
    }));

    const totalPages = Math.ceil(totalMatching / limit) || 1;

    return successResponse({
      tasks: enrichedTasks,
      pagination: {
        total: totalMatching,
        page,
        limit,
        totalPages,
        hasMore: page < totalPages,
      },
      counts: {
        all: totalAll,
        upcoming: totalUpcoming,
        overdue: totalOverdue,
        completed: totalCompleted,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
