import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema(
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
      required: [true, "Task title is required"],
      trim: true,
      maxlength: [200, "Task title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      enum: {
        values: ["Task", "Milestone"],
        message: "{VALUE} is not a valid task type",
      },
      default: "Task",
    },
    priority: {
      type: String,
      enum: {
        values: ["Low", "Medium", "High", "Urgent"],
        message: "{VALUE} is not a valid priority",
      },
      default: "Medium",
    },
    deadline: {
      type: Date,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["To Do", "In Progress", "Completed"],
        message: "{VALUE} is not a valid task status",
      },
      default: "To Do",
      index: true,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

TaskSchema.index({ user: 1, project: 1, status: 1 });
TaskSchema.index({ user: 1, project: 1, deadline: 1 });

const Task = mongoose.models.Task || mongoose.model("Task", TaskSchema);

export default Task;
