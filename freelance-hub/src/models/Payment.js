import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project reference is required"],
      index: true,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: [true, "Client reference is required"],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [0, "Amount cannot be negative"],
    },
    type: {
      type: String,
      enum: {
        values: ["Advance", "Milestone", "Final", "Other"],
        message: "{VALUE} is not a valid payment type",
      },
      default: "Milestone",
      index: true,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    method: {
      type: String,
      trim: true,
      default: "",
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

PaymentSchema.index({ user: 1, project: 1, date: -1 });
PaymentSchema.index({ user: 1, client: 1, date: -1 });

const Payment = mongoose.models.Payment || mongoose.model("Payment", PaymentSchema);

export default Payment;
