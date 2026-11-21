import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const taskTypeEnum = ["Task", "Milestone"];
export const taskPriorityEnum = ["Low", "Medium", "High", "Urgent"];
export const taskStatusEnum = ["To Do", "In Progress", "Completed"];

export const createTaskSchema = z.object({
  project: z
    .string({ required_error: "Project ID is required" })
    .regex(objectIdRegex, "Invalid Project ID format"),
  title: z
    .string({ required_error: "Task title is required" })
    .trim()
    .min(1, "Title cannot be empty")
    .max(200, "Title cannot exceed 200 characters"),
  description: z.string().trim().optional().default(""),
  type: z.enum(taskTypeEnum).default("Task"),
  priority: z.enum(taskPriorityEnum).default("Medium"),
  deadline: z.coerce.date().optional(),
  status: z.enum(taskStatusEnum).default("To Do"),
  completedAt: z.coerce.date().nullable().optional(),
});

export const updateTaskSchema = createTaskSchema.partial();
