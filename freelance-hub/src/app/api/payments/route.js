export const dynamic = "force-dynamic";

import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { Payment } from "@/models";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId, escapeRegex } from "@/lib/api";

// GET /api/payments - Global payment ledger scoped to current user
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const client = searchParams.get("client");
    const project = searchParams.get("project");
    const type = searchParams.get("type");
    const from = searchParams.get("from") || searchParams.get("startDate");
    const to = searchParams.get("to") || searchParams.get("endDate");
    const search = searchParams.get("search")?.trim();

    const query = { user: user._id };

    if (client) {
      if (!isValidObjectId(client)) {
        return errorResponse("Invalid Client ID format", 400);
      }
      query.client = client;
    }
    if (project) {
      if (!isValidObjectId(project)) {
        return errorResponse("Invalid Project ID format", 400);
      }
      query.project = project;
    }
    if (type && ["Advance", "Milestone", "Final", "Other"].includes(type)) {
      query.type = type;
    }

    if (from || to) {
      query.date = {};
      if (from) {
        if (isNaN(Date.parse(from))) {
          return errorResponse("Invalid from/startDate format", 400);
        }
        query.date.$gte = new Date(from);
      }
      if (to) {
        if (isNaN(Date.parse(to))) {
          return errorResponse("Invalid to/endDate format", 400);
        }
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    if (search) {
      const sanitized = escapeRegex(search);
      const regex = new RegExp(sanitized, "i");
      query.$or = [{ method: regex }, { note: regex }];
    }

    const aggMatch = {
      ...query,
      user: new mongoose.Types.ObjectId(user._id),
    };
    if (aggMatch.client) aggMatch.client = new mongoose.Types.ObjectId(aggMatch.client);
    if (aggMatch.project) aggMatch.project = new mongoose.Types.ObjectId(aggMatch.project);

    const totalAgg = await Payment.aggregate([
      { $match: aggMatch },
      { $group: { _id: null, totalAmount: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);

    const totalFilteredAmount = totalAgg.length > 0 ? totalAgg[0].totalAmount : 0;
    const totalCount = totalAgg.length > 0 ? totalAgg[0].count : 0;

    const hasPaging = searchParams.has("page") || searchParams.has("limit");
    const pageNum = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "50", 10)));

    let queryBuilder = Payment.find(query)
      .populate("project", "title agreedAmount budget")
      .populate("client", "name companyName email")
      .sort({ date: -1, createdAt: -1 });

    if (hasPaging) {
      queryBuilder = queryBuilder.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    const payments = await queryBuilder.lean();

    return successResponse({
      payments,
      total: totalFilteredAmount,
      totalAmount: totalFilteredAmount,
      summary: {
        totalAmount: totalFilteredAmount,
        totalTransactions: totalCount,
      },
      pagination: hasPaging
        ? {
            page: pageNum,
            limit: limitNum,
            totalCount,
            totalPages: Math.ceil(totalCount / limitNum),
            hasMore: pageNum * limitNum < totalCount,
          }
        : undefined,
    });
  } catch (error) {
    return handleError(error);
  }
}
