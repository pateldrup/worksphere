export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Project, Client, Payment } from "@/models";
import { createProjectSchema } from "@/validators";
import { successResponse, errorResponse, handleError, isValidObjectId, escapeRegex } from "@/lib/api";
import { logActivity } from "@/lib/activity";

// GET /api/projects - List all projects with payment status and financials
export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const client = searchParams.get("client");
    const status = searchParams.get("status");

    const query = {};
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
    const payments = await Payment.find({ project: { $in: projectIds } }).select("project amount").lean();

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

// POST /api/projects - Create a new project
export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const validatedData = createProjectSchema.parse(body);

    // Verify client exists
    const clientExists = await Client.findById(validatedData.client);
    if (!clientExists) {
      return errorResponse("The specified client does not exist", 404);
    }

    const project = await Project.create(validatedData);

    await logActivity(project._id, "project", `Project "${project.title}" created`);

    return successResponse(project, 201);
  } catch (error) {
    return handleError(error);
  }
}
