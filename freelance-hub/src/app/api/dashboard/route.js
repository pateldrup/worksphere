import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { Project, Payment, Task } from "@/models";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/dashboard - Aggregated analytics and reporting via MongoDB pipelines (user-scoped).
 */
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const userObjectId = new mongoose.Types.ObjectId(user._id);
    const now = new Date();
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    // Run independent queries in parallel with Promise.all, all scoped to userObjectId
    const [
      totalEarningsAgg,
      outstandingAgg,
      statusDistributionAgg,
      overdueTasksCount,
      monthlyEarningsAgg,
      upcomingTasks,
      upcomingProjects,
      recentPayments,
    ] = await Promise.all([
      // 1. Total Earnings: Sum of current user's payments
      Payment.aggregate([
        {
          $match: { user: userObjectId },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
          },
        },
      ]),

      // 2. Total Outstanding: Sum of (agreedAmount - paid) over user's non-cancelled projects, never negative
      Project.aggregate([
        {
          $match: {
            user: userObjectId,
            status: { $ne: "Cancelled" },
          },
        },
        {
          $lookup: {
            from: "payments",
            let: { projectId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$project", "$$projectId"] },
                      { $eq: ["$user", userObjectId] },
                    ],
                  },
                },
              },
            ],
            as: "payments",
          },
        },
        {
          $project: {
            effectiveAgreed: {
              $ifNull: ["$agreedAmount", { $ifNull: ["$budget", 0] }],
            },
            paidAmount: { $sum: "$payments.amount" },
          },
        },
        {
          $project: {
            outstanding: {
              $max: [0, { $subtract: ["$effectiveAgreed", "$paidAmount"] }],
            },
          },
        },
        {
          $group: {
            _id: null,
            totalOutstanding: { $sum: "$outstanding" },
          },
        },
      ]),

      // 3. Project Status Distribution: Group by status for current user
      Project.aggregate([
        {
          $match: { user: userObjectId },
        },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      // 4. Overdue Tasks Count: deadline < today, status != Completed for current user
      Task.countDocuments({
        user: user._id,
        deadline: { $lt: now },
        status: { $ne: "Completed" },
      }),

      // 5. Monthly Earnings: Group by year and month for the last 6 months for current user
      Payment.aggregate([
        {
          $match: {
            user: userObjectId,
            date: { $gte: sixMonthsAgo },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
            },
            total: { $sum: "$amount" },
            transactions: { $sum: 1 },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1 },
        },
      ]),

      // 6. Upcoming Tasks within 14 days for current user
      Task.find({
        user: user._id,
        deadline: { $gte: now, $lte: in14Days },
        status: { $ne: "Completed" },
      })
        .populate("project", "title")
        .select("title deadline status priority type project")
        .lean(),

      // 7. Upcoming Projects within 14 days for current user
      Project.find({
        user: user._id,
        deadline: { $gte: now, $lte: in14Days },
        status: { $nin: ["Completed", "Cancelled"] },
      })
        .select("title deadline status priority")
        .lean(),

      // 8. Recent Payments: Last 5 payments for current user
      Payment.find({ user: user._id })
        .populate("client", "name companyName")
        .populate("project", "title")
        .sort({ date: -1, createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const totalEarnings = totalEarningsAgg[0]?.total || 0;
    const totalOutstanding = outstandingAgg[0]?.totalOutstanding || 0;

    // Process Status Distribution including statuses with 0 count
    const allStatuses = ["Planning", "In Progress", "On Hold", "Completed", "Cancelled"];
    const statusMap = statusDistributionAgg.reduce((acc, curr) => {
      if (curr._id) acc[curr._id] = curr.count;
      return acc;
    }, {});

    const projectStatusDistribution = allStatuses.map((status) => ({
      status,
      count: statusMap[status] || 0,
    }));

    const activeProjectsCount =
      (statusMap["In Progress"] || 0) + (statusMap["Planning"] || 0);
    const completedProjectsCount = statusMap["Completed"] || 0;

    // Process Monthly Earnings for last 6 months, filling missing months with 0
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyEarnings = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const label = `${monthNames[month - 1]} ${year}`;

      const found = monthlyEarningsAgg.find(
        (m) => m._id.year === year && m._id.month === month
      );

      const totalVal = found ? found.total : 0;
      monthlyEarnings.push({
        month: label,
        total: totalVal,
        earnings: totalVal,
        transactions: found ? found.transactions : 0,
        year,
        monthNum: month,
      });
    }

    // Process Upcoming Deadlines: next 5 items (projects and tasks merged and sorted)
    const upcomingDeadlines = [
      ...upcomingTasks.map((t) => ({
        _id: t._id,
        type: t.type === "Milestone" ? "Milestone" : "Task",
        kind: t.type === "Milestone" ? "Milestone" : "Task",
        title: t.title,
        projectName: t.project?.title || "Project Item",
        parentTitle: t.project?.title || "Project Item",
        deadline: t.deadline,
        status: t.status,
        priority: t.priority,
        projectId: t.project?._id,
      })),
      ...upcomingProjects.map((p) => ({
        _id: p._id,
        type: "Project",
        kind: "Project",
        title: p.title,
        projectName: p.title,
        parentTitle: p.title,
        deadline: p.deadline,
        status: p.status,
        priority: p.priority,
        projectId: p._id,
      })),
    ]
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .slice(0, 5);

    return successResponse({
      activeProjectsCount,
      completedProjectsCount,
      totalEarnings,
      totalOutstanding,
      overdueTasksCount,
      projectStatusDistribution,
      monthlyEarnings,
      upcomingDeadlines,
      recentPayments,
    });
  } catch (error) {
    return handleError(error);
  }
}
