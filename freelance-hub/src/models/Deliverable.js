import mongoose from "mongoose";

const DeliverableLinkSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, "Link label is required"],
      trim: true,
    },
    url: {
      type: String,
      required: [true, "Link URL is required"],
      trim: true,
    },
  },
  { _id: false }
);

const DeliverableHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: {
        values: ["Pending", "Submitted", "Approved", "Revision Required"],
        message: "{VALUE} is not a valid deliverable status",
      },
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const DeliverableSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: [true, "Deliverable title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    submissionDate: {
      type: Date,
    },
    links: {
      type: [DeliverableLinkSchema],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: ["Pending", "Submitted", "Approved", "Revision Required"],
        message: "{VALUE} is not a valid deliverable status",
      },
      default: "Pending",
      index: true,
    },
    history: {
      type: [DeliverableHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

DeliverableSchema.index({ user: 1, project: 1, status: 1 });

const Deliverable =
  mongoose.models.Deliverable ||
  mongoose.model("Deliverable", DeliverableSchema);

export default Deliverable;
