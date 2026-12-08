import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { Project } from "@/models";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/reports - Financial and project reporting using MongoDB aggregation (user-scoped)
 */
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const client = searchParams.get("client");
    const status = searchParams.get("status");
    const from = searchParams.get("from") || searchParams.get("startDate");
    const to = searchParams.get("to") || searchParams.get("endDate");

    const userObjectId = new mongoose.Types.ObjectId(user._id);
    const matchStage = { user: userObjectId };

    // 1. Client filter
    if (client && client !== "all") {
      if (!isValidObjectId(client)) {
        return errorResponse("Invalid Client ID format", 400);
      }
      matchStage.client = new mongoose.Types.ObjectId(client);
    }

    // 2. Status filter
    if (status && status !== "all") {
      matchStage.status = status;
    }

    // 3. Date range filter on project startDate or deadline
    if (from || to) {
      const dateFilters = [];
      let fromDate = null;
      let toDate = null;

      if (from) {
        if (isNaN(Date.parse(from))) {
          return errorResponse("Invalid from date format", 400);
        }
        fromDate = new Date(from);
      }

      if (to) {
        if (isNaN(Date.parse(to))) {
          return errorResponse("Invalid to date format", 400);
        }
        toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
      }

      if (fromDate && toDate) {
        dateFilters.push({
          $or: [
            { startDate: { $gte: fromDate, $lte: toDate } },
            { deadline: { $gte: fromDate, $lte: toDate } },
            {
              $and: [
                { startDate: { $lte: fromDate } },
                { deadline: { $gte: toDate } },
              ],
            },
          ],
        });
      } else if (fromDate) {
        dateFilters.push({
          $or: [
            { startDate: { $gte: fromDate } },
            { deadline: { $gte: fromDate } },
          ],
        });
      } else if (toDate) {
        dateFilters.push({
          $or: [
            { startDate: { $lte: toDate } },
            { deadline: { $lte: toDate } },
          ],
        });
      }

      if (dateFilters.length > 0) {
        matchStage.$and = dateFilters;
      }
    }

    // Aggregation pipeline: lookup client and payments for this user
    const pipeline = [
      { $match: matchStage },
      {
        $lookup: {
          from: "clients",
          let: { clientId: "$client" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$_id", "$$clientId"] },
                    { $eq: ["$user", userObjectId] },
                  ],
                },
              },
            },
          ],
          as: "clientData",
        },
      },
      {
        $unwind: {
          path: "$clientData",
          preserveNullAndEmptyArrays: true,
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
        $addFields: {
          budget: { $ifNull: ["$budget", 0] },
          agreedAmount: {
            $ifNull: ["$agreedAmount", { $ifNull: ["$budget", 0] }],
          },
          paid: { $sum: "$payments.amount" },
        },
      },
      {
        $addFields: {
          outstanding: {
            $max: [0, { $subtract: ["$agreedAmount", "$paid"] }],
          },
          projectTitle: "$title",
          title: "$title",
          clientName: { $ifNull: ["$clientData.name", "Individual"] },
          clientCompany: "$clientData.companyName",
          clientEmail: "$clientData.email",
          clientId: "$clientData._id",
        },
      },
      {
        $sort: { createdAt: -1 },
      },
    ];

    const rawProjects = await Project.aggregate(pipeline);

    const rows = rawProjects.map((p) => ({
      _id: p._id,
      projectTitle: p.projectTitle || p.title,
      title: p.title || p.projectTitle,
      clientName: p.clientName || "Individual",
      clientCompany: p.clientCompany || "",
      clientEmail: p.clientEmail || "",
      clientId: p.clientId,
      status: p.status,
      priority: p.priority,
      budget: p.budget || 0,
      agreedAmount: p.agreedAmount || p.budget || 0,
      paid: p.paid || 0,
      outstanding: p.outstanding || 0,
      deadline: p.deadline || null,
      startDate: p.startDate || null,
      createdAt: p.createdAt,
    }));

    const summary = {
      projectCount: rows.length,
      totalProjects: rows.length,
      totalBudget: rows.reduce((sum, r) => sum + (r.budget || 0), 0),
      totalAgreed: rows.reduce((sum, r) => sum + (r.agreedAmount || 0), 0),
      totalPaid: rows.reduce((sum, r) => sum + (r.paid || 0), 0),
      totalOutstanding: rows.reduce((sum, r) => sum + (r.outstanding || 0), 0),
    };

    return successResponse({
      rows,
      projects: rows,
      summary,
    });
  } catch (error) {
    return handleError(error);
  }
}
