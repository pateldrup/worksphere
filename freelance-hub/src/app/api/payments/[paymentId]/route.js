export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Payment, Project } from "@/models";
import { updatePaymentSchema } from "@/validators";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { getProjectFinancials } from "@/lib/projectStats";
import { formatCurrency } from "@/lib/utils";
import { logActivity } from "@/lib/activity";

// GET /api/payments/[paymentId] - Get a single payment (user-scoped)
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { paymentId } = await params;

    if (!isValidObjectId(paymentId)) {
      return errorResponse("Invalid Payment ID format", 400);
    }

    const payment = await Payment.findOne({ _id: paymentId, user: user._id })
      .populate("project", "title")
      .populate("client", "name companyName")
      .lean();
    if (!payment) {
      return errorResponse("Payment record not found", 404);
    }

    return successResponse(payment);
  } catch (error) {
    return handleError(error);
  }
}

// PUT /api/payments/[paymentId] - Update payment with balance overage check (user-scoped)
export async function PUT(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { paymentId } = await params;

    if (!isValidObjectId(paymentId)) {
      return errorResponse("Invalid Payment ID format", 400);
    }

    const payment = await Payment.findOne({ _id: paymentId, user: user._id });
    if (!payment) {
      return errorResponse("Payment record not found", 404);
    }

    const body = await request.json();
    const validatedData = updatePaymentSchema.parse(body);

    const project = await Project.findOne({ _id: payment.project, user: user._id });
    if (!project) {
      return errorResponse("Parent project not found", 404);
    }

    // If payment amount is being updated, verify it does not exceed allowed balance (excluding current payment)
    if (typeof validatedData.amount === "number") {
      const agreedAmount =
        typeof project.agreedAmount === "number"
          ? project.agreedAmount
          : project.budget || 0;

      const otherPayments = await Payment.find({
        user: user._id,
        project: payment.project,
        _id: { $ne: paymentId },
      })
        .select("amount")
        .lean();

      const otherPaid = otherPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const maxAllowed = Math.max(0, agreedAmount - otherPaid);

      if (validatedData.amount > maxAllowed) {
        return errorResponse(
          `Payment exceeds outstanding amount of ${formatCurrency(maxAllowed)}`,
          400,
          {
            agreedAmount,
            otherPaid,
            maxAllowed,
            attemptedAmount: validatedData.amount,
          }
        );
      }
    }

    const updatedPayment = await Payment.findOneAndUpdate(
      { _id: paymentId, user: user._id },
      validatedData,
      {
        new: true,
        runValidators: true,
      }
    );

    const updatedFinancials = await getProjectFinancials(payment.project, user._id);

    await logActivity(
      payment.project,
      "payment",
      `Payment details updated: ${formatCurrency(updatedPayment.amount)} (${updatedPayment.type})`,
      user._id
    );

    return successResponse({
      payment: updatedPayment,
      stats: updatedFinancials,
    });
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/payments/[paymentId] - Delete payment record (user-scoped)
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await connectDB();
    const { paymentId } = await params;

    if (!isValidObjectId(paymentId)) {
      return errorResponse("Invalid Payment ID format", 400);
    }

    const payment = await Payment.findOne({ _id: paymentId, user: user._id });
    if (!payment) {
      return errorResponse("Payment record not found", 404);
    }

    const projectId = payment.project;
    const amountDeleted = payment.amount;
    await Payment.findOneAndDelete({ _id: paymentId, user: user._id });

    const updatedFinancials = await getProjectFinancials(projectId, user._id);

    await logActivity(
      projectId,
      "payment",
      `Payment of ${formatCurrency(amountDeleted)} deleted`,
      user._id
    );

    return successResponse({
      message: "Payment successfully deleted",
      deletedPaymentId: paymentId,
      stats: updatedFinancials,
    });
  } catch (error) {
    return handleError(error);
  }
}
