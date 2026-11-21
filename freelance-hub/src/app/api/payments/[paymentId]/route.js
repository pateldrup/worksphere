export const dynamic = "force-dynamic";

import connectDB from "@/lib/db";
import { Payment, Project } from "@/models";
import { updatePaymentSchema } from "@/validators";
import { successResponse, errorResponse, handleError, isValidObjectId } from "@/lib/api";
import { getProjectFinancials } from "@/lib/projectStats";
import { formatCurrency } from "@/lib/utils";
import { logActivity } from "@/lib/activity";

// GET /api/payments/[paymentId] - Get a single payment
export async function GET(request, { params }) {
  try {
    await connectDB();
    const { paymentId } = await params;

    if (!isValidObjectId(paymentId)) {
      return errorResponse("Invalid Payment ID format", 400);
    }

    const payment = await Payment.findById(paymentId)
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

// PUT /api/payments/[paymentId] - Update payment with balance overage check
export async function PUT(request, { params }) {
  try {
    await connectDB();
    const { paymentId } = await params;

    if (!isValidObjectId(paymentId)) {
      return errorResponse("Invalid Payment ID format", 400);
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return errorResponse("Payment record not found", 404);
    }

    const body = await request.json();
    const validatedData = updatePaymentSchema.parse(body);

    const project = await Project.findById(payment.project);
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
        project: payment.project,
        _id: { $ne: paymentId },
      }).select("amount").lean();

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

    const updatedPayment = await Payment.findByIdAndUpdate(
      paymentId,
      validatedData,
      {
        new: true,
        runValidators: true,
      }
    );

    const updatedFinancials = await getProjectFinancials(payment.project);

    await logActivity(
      payment.project,
      "payment",
      `Payment details updated: ${formatCurrency(updatedPayment.amount)} (${updatedPayment.type})`
    );

    return successResponse({
      payment: updatedPayment,
      stats: updatedFinancials,
    });
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/payments/[paymentId] - Delete payment record
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const { paymentId } = await params;

    if (!isValidObjectId(paymentId)) {
      return errorResponse("Invalid Payment ID format", 400);
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return errorResponse("Payment record not found", 404);
    }

    const projectId = payment.project;
    const amountDeleted = payment.amount;
    await Payment.findByIdAndDelete(paymentId);

    const updatedFinancials = await getProjectFinancials(projectId);

    await logActivity(
      projectId,
      "payment",
      `Payment of ${formatCurrency(amountDeleted)} deleted`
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
