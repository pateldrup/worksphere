export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Payment, Project } from "@/models";
import { recordPaymentSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { getProjectFinancials } from "@/lib/projectStats";
import { formatCurrency } from "@/lib/utils";
import { logActivity } from "@/lib/activity";

// GET /api/projects/[id]/payments - Get payments and financial summary for a user's project
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Project ID format", 400);
    }

    const project = await Project.findOne({ _id: id, user: user._id })
      .select("_id title client agreedAmount budget")
      .lean();
    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const [payments, financials] = await Promise.all([
      Payment.find({ project: id, user: user._id }).sort({ date: -1, createdAt: -1 }).lean(),
      getProjectFinancials(id, user._id),
    ]);

    return successResponse({
      project: {
        _id: project._id,
        title: project.title,
      },
      payments,
      stats: financials,
    });
  } catch (error) {
    return handleError(error);
  }
}

// POST /api/projects/[id]/payments - Record a payment with strict overpayment prevention (user-scoped)
export async function POST(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return errorResponse("Invalid Project ID format", 400);
    }

    const project = await Project.findOne({ _id: id, user: user._id });
    if (!project) {
      return errorResponse("Project not found", 404);
    }

    const body = await request.json();
    const validatedData = recordPaymentSchema.parse(body);

    const agreedAmount =
      typeof project.agreedAmount === "number"
        ? project.agreedAmount
        : project.budget || 0;

    // Sum existing payments for this project
    const existingPayments = await Payment.find({ project: id, user: user._id })
      .select("amount")
      .lean();
    const currentPaid = existingPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const outstanding = Math.max(0, agreedAmount - currentPaid);

    // Business Logic Rule: Reject payment that would make totalPaid exceed agreedAmount
    if (validatedData.amount > outstanding) {
      return errorResponse(
        `Payment exceeds outstanding amount of ${formatCurrency(outstanding)}`,
        400,
        {
          agreedAmount,
          currentPaid,
          outstanding,
          attemptedAmount: validatedData.amount,
        }
      );
    }

    const payment = await Payment.create({
      ...validatedData,
      user: user._id,
      project: id,
      client: project.client,
    });

    const updatedFinancials = await getProjectFinancials(id, user._id);

    // Log activity
    await logActivity(
      id,
      "payment",
      `Payment of ${formatCurrency(payment.amount)} recorded (${payment.type})`,
      user._id
    );

    return successResponse(
      {
        payment,
        stats: updatedFinancials,
      },
      201
    );
  } catch (error) {
    return handleError(error);
  }
}
