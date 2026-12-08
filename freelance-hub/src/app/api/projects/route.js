export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Project, Client, Payment } from "@/models";
import { createProjectSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId, escapeRegex } from "@/lib/api";
import { logActivity } from "@/lib/activity";

// GET /api/projects - List current user's projects with payment status and financials
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const client = searchParams.get("client");
    const status = searchParams.get("status");

    const query = { user: user._id };
    if (client) {
      if (!isValidObjectId(client)) {
        return errorResponse("Invalid Client ID format", 400);
      }
      query.client = client;
    }
    if (status) query.status = status;
    if (search) {
      const sanitized = escapeRegex(search);
      const regex = new RegExp(sanitized, "i");
      query.$or = [{ title: regex }, { description: regex }];
    }

    const projects = await Project.find(query)
      .populate("client", "name companyName email")
      .sort({ createdAt: -1 })
      .lean();

    // Fetch payments for these projects to compute financials
    const projectIds = projects.map((p) => p._id);
    const payments = await Payment.find({
      user: user._id,
      project: { $in: projectIds },
    })
      .select("project amount")
      .lean();

    const paymentsByProject = payments.reduce((acc, p) => {
      const pid = p.project.toString();
      acc[pid] = (acc[pid] || 0) + (p.amount || 0);
      return acc;
    }, {});

    const enrichedProjects = projects.map((p) => {
      const agreed = typeof p.agreedAmount === "number" ? p.agreedAmount : p.budget || 0;
      const paid = paymentsByProject[p._id.toString()] || 0;
      const outstanding = Math.max(0, agreed - paid);

      let paymentStatus = "Unpaid";
      if (paid >= agreed && agreed > 0) {
        paymentStatus = "Fully Paid";
      } else if (paid > 0) {
        paymentStatus = "Partially Paid";
      } else if (agreed === 0 && paid === 0) {
        paymentStatus = "Fully Paid";
      }

      return {
        ...p,
        totalPaid: paid,
        paidAmount: paid,
        outstanding,
        paymentStatus,
      };
    });

    return successResponse({
      projects: enrichedProjects,
      total: enrichedProjects.length,
    });
  } catch (error) {
    return handleError(error);
  }
}

// POST /api/projects - Create a new project for the current user
export async function POST(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();

    const body = await request.json();
    const validatedData = createProjectSchema.parse(body);

    // Verify client exists and belongs to the current user
    const clientExists = await Client.findOne({
      _id: validatedData.client,
      user: user._id,
    });
    if (!clientExists) {
      return errorResponse("The specified client does not exist", 404);
    }

    const project = await Project.create({
      ...validatedData,
      user: user._id,
    });

    await logActivity(project._id, "project", `Project "${project.title}" created`, user._id);

    return successResponse(project, 201);
  } catch (error) {
    return handleError(error);
  }
}
