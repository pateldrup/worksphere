import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { Project } from "@/models";
import { NextResponse } from "next/server";
import { format } from "date-fns";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, isValidObjectId } from "@/lib/api";

export const dynamic = "force-dynamic";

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

    if (client && client !== "all") {
      if (!isValidObjectId(client)) {
        return errorResponse("Invalid Client ID format", 400);
      }
      matchStage.client = new mongoose.Types.ObjectId(client);
    }

    if (status && status !== "all") {
      matchStage.status = status;
    }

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
          clientName: "$clientData.name",
          clientCompany: "$clientData.companyName",
        },
      },
      { $sort: { createdAt: -1 } },
    ];

    const projects = await Project.aggregate(pipeline);

    const headers = [
      "Project Title",
      "Client Name",
      "Company",
      "Status",
      "Priority",
      "Budget (INR)",
      "Agreed Amount (INR)",
      "Total Paid (INR)",
      "Outstanding (INR)",
      "Deadline",
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = projects.map((p) => [
      escapeCsv(p.title),
      escapeCsv(p.clientName || "Individual"),
      escapeCsv(p.clientCompany || ""),
      escapeCsv(p.status),
      escapeCsv(p.priority),
      escapeCsv(p.budget),
      escapeCsv(p.agreedAmount),
      escapeCsv(p.paid),
      escapeCsv(p.outstanding),
      escapeCsv(p.deadline ? format(new Date(p.deadline), "yyyy-MM-dd") : ""),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="freelance-hub-report-${format(
          new Date(),
          "yyyy-MM-dd"
        )}.csv"`,
      },
    });
  } catch {
    return errorResponse("Failed to export report CSV", 500);
  }
}
