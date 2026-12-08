import { Task, Project, Payment } from "@/models";

/**
 * Reusable function to recalculate and persist project progress percentage.
 *
 * Formula:
 *   progress = Math.round((completedTasks / totalTasks) * 100)
 *   Returns 0 if there are no tasks.
 *   Saves the recalculated progress on the Project document.
 *
 * @param {string|import("mongoose").Types.ObjectId} projectId - The MongoDB ObjectId of the Project.
 * @param {string|import("mongoose").Types.ObjectId} [userId] - Optional owner User ObjectId for tenant scoping.
 * @returns {Promise<number>} - The updated progress percentage (0 - 100).
 */
export async function recalculateProjectProgress(projectId, userId) {
  if (!projectId) return 0;

  const taskFilter = userId ? { project: projectId, user: userId } : { project: projectId };
  const projectFilter = userId ? { _id: projectId, user: userId } : { _id: projectId };

  const totalTasks = await Task.countDocuments(taskFilter);

  if (totalTasks === 0) {
    await Project.findOneAndUpdate(projectFilter, { progress: 0 });
    return 0;
  }

  const completedTasks = await Task.countDocuments({
    ...taskFilter,
    status: "Completed",
  });

  const progress = Math.min(100, Math.max(0, Math.round((completedTasks / totalTasks) * 100)));

  await Project.findOneAndUpdate(projectFilter, { progress });
  return progress;
}

/**
 * Calculate Financial Totals and Payment Settlement Status for a Project.
 *
 * Business logic:
 * - agreedAmount = project.agreedAmount ?? project.budget ?? 0
 * - totalPaid = sum of the project's payments
 * - outstanding = Math.max(0, agreedAmount - totalPaid)
 * - paymentStatus:
 *     - "Unpaid" if totalPaid === 0
 *     - "Partially Paid" if 0 < totalPaid < agreedAmount
 *     - "Fully Paid" if totalPaid >= agreedAmount
 *
 * @param {string|import("mongoose").Types.ObjectId} projectId - The MongoDB ObjectId of the Project.
 * @param {string|import("mongoose").Types.ObjectId} [userId] - Optional owner User ObjectId for tenant scoping.
 * @returns {Promise<{agreedAmount: number, totalPaid: number, paidAmount: number, outstanding: number, paymentStatus: "Unpaid"|"Partially Paid"|"Fully Paid", paymentProgress: number}|null>}
 */
export async function getProjectFinancials(projectId, userId) {
  if (!projectId) return null;

  const projectFilter = userId ? { _id: projectId, user: userId } : { _id: projectId };
  const project = await Project.findOne(projectFilter).lean();
  if (!project) return null;

  const agreedAmount =
    typeof project.agreedAmount === "number"
      ? project.agreedAmount
      : project.budget || 0;

  const paymentFilter = userId ? { project: projectId, user: userId } : { project: projectId };
  const payments = await Payment.find(paymentFilter).select("amount").lean();
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const outstanding = Math.max(0, agreedAmount - totalPaid);

  let paymentStatus = "Unpaid";
  if (totalPaid >= agreedAmount && agreedAmount > 0) {
    paymentStatus = "Fully Paid";
  } else if (totalPaid > 0) {
    paymentStatus = "Partially Paid";
  } else if (agreedAmount === 0 && totalPaid === 0) {
    paymentStatus = "Fully Paid";
  }

  const paymentProgress =
    agreedAmount > 0 ? Math.min(100, Math.round((totalPaid / agreedAmount) * 100)) : 100;

  return {
    agreedAmount,
    totalPaid,
    paidAmount: totalPaid,
    outstanding,
    paymentStatus,
    paymentProgress,
  };
}
