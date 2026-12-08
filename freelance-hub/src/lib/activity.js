import connectDB from "@/lib/db";
import Activity from "@/models/Activity";

/**
 * Log an activity entry for a project.
 * Designed to be resilient so that an activity logging issue does not interrupt primary mutations.
 *
 * @param {string|import("mongoose").Types.ObjectId} projectId
 * @param {"project"|"task"|"deliverable"|"payment"|"comment"} type
 * @param {string} message
 * @param {string|import("mongoose").Types.ObjectId} [userId]
 */
export async function logActivity(projectId, type, message, userId) {
  try {
    if (!projectId || !message) return null;
    await connectDB();
    return await Activity.create({
      ...(userId ? { user: userId } : {}),
      project: projectId,
      type,
      message: message.trim(),
      createdAt: new Date(),
    });
  } catch {
    // Silently handle activity logging error to ensure primary mutations are never interrupted
    return null;
  }
}
