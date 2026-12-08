import mongoose from "mongoose";

const ProjectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: [true, "Client reference is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
      maxlength: [180, "Project title cannot exceed 180 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    budget: {
      type: Number,
      min: [0, "Budget cannot be negative"],
      default: 0,
    },
    agreedAmount: {
      type: Number,
      min: [0, "Agreed amount cannot be negative"],
      default: function () {
        return typeof this.budget === "number" ? this.budget : 0;
      },
    },
    startDate: {
      type: Date,
    },
    deadline: {
      type: Date,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["Planning", "In Progress", "On Hold", "Completed", "Cancelled"],
        message: "{VALUE} is not a supported project status",
      },
      default: "Planning",
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: ["Low", "Medium", "High", "Urgent"],
        message: "{VALUE} is not a supported project priority",
      },
      default: "Medium",
    },
    progress: {
      type: Number,
      min: [0, "Progress cannot be less than 0"],
      max: [100, "Progress cannot exceed 100"],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

ProjectSchema.index({ user: 1, client: 1, status: 1 });
ProjectSchema.index({ user: 1, status: 1, deadline: 1 });

const Project = mongoose.models.Project || mongoose.model("Project", ProjectSchema);

export default Project;
