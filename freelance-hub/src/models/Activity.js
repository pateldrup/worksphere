import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project reference is required"],
      index: true,
    },
    type: {
      type: String,
      enum: {
        values: ["project", "task", "deliverable", "payment", "comment"],
        message: "{VALUE} is not a valid activity type",
      },
      required: [true, "Activity type is required"],
      index: true,
    },
    message: {
      type: String,
      required: [true, "Activity message is required"],
      trim: true,
      maxlength: [500, "Activity message cannot exceed 500 characters"],
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

// Prevent model re-compilation in development
export default mongoose.models.Activity || mongoose.model("Activity", ActivitySchema);
