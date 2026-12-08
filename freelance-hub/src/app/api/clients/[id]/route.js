export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Client, Project, Task, Deliverable, Payment, Activity, Comment } from "@/models";
import { updateClientSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";

// GET /api/clients/[id] - Get client profile, projects, payments, and financial stats (user-scoped)
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Client ID format", 400);
    }

    const client = await Client.findOne({ _id: id, user: user._id }).lean();
    if (!client) {
      return errorResponse("Client not found", 404);
    }

    // Fetch related projects and payments in parallel
    const [projects, payments] = await Promise.all([
      Project.find({ client: id, user: user._id }).sort({ createdAt: -1 }).lean(),
      Payment.find({ client: id, user: user._id })
        .populate("project", "title")
        .sort({ date: -1 })
        .lean(),
    ]);

    // Financial aggregates
    const totalAgreed = projects.reduce((sum, p) => {
      const amount = typeof p.agreedAmount === "number" ? p.agreedAmount : p.budget || 0;
      return sum + amount;
    }, 0);

    const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalOutstanding = Math.max(0, totalAgreed - totalPaid);

    return successResponse({
      client,
      projects,
      payments,
      stats: {
        totalProjects: projects.length,
        totalAgreed,
        totalPaid,
        totalOutstanding,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

// PUT /api/clients/[id] - Update client information (user-scoped)
export async function PUT(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Client ID format", 400);
    }

    const body = await request.json();
    const validatedData = updateClientSchema.parse(body);

    // If email is provided, check if another client owned by this user has this email
    if (validatedData.email) {
      const existing = await Client.findOne({
        user: user._id,
        email: validatedData.email.toLowerCase(),
        _id: { $ne: id },
      });

      if (existing) {
        return errorResponse("A client with this email address already exists", 409, {
          field: "email",
          value: validatedData.email,
        });
      }
    }

    const updatedClient = await Client.findOneAndUpdate(
      { _id: id, user: user._id },
      validatedData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedClient) {
      return errorResponse("Client not found", 404);
    }

    return successResponse(updatedClient);
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/clients/[id] - Cascade delete user's client & all associated projects, tasks, deliverables, payments
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Client ID format", 400);
    }

    const client = await Client.findOne({ _id: id, user: user._id });
    if (!client) {
      return errorResponse("Client not found", 404);
    }

    // Identify all associated projects belonging to this user
    const projects = await Project.find({ client: id, user: user._id }).select("_id").lean();
    const projectIds = projects.map((p) => p._id);

    // Cascade delete across all related collections scoped by user
    const [tasksRes, deliverablesRes, paymentsRes, projectsRes] = await Promise.all([
      Task.deleteMany({ user: user._id, project: { $in: projectIds } }),
      Deliverable.deleteMany({ user: user._id, project: { $in: projectIds } }),
      Payment.deleteMany({
        user: user._id,
        $or: [{ client: id }, { project: { $in: projectIds } }],
      }),
      Activity.deleteMany({ project: { $in: projectIds } }),
      Comment.deleteMany({ project: { $in: projectIds } }),
      Project.deleteMany({ client: id, user: user._id }),
    ]);

    // Finally delete the client
    await Client.findOneAndDelete({ _id: id, user: user._id });

    return successResponse({
      message: "Client and all associated projects, tasks, deliverables, and payments successfully deleted",
      deletedClientId: id,
      cascadeSummary: {
        projectsDeleted: projectsRes.deletedCount,
        tasksDeleted: tasksRes.deletedCount,
        deliverablesDeleted: deliverablesRes.deletedCount,
        paymentsDeleted: paymentsRes.deletedCount,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
