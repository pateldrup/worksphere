import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const projectStatusEnum = [
  "Planning",
  "In Progress",
  "On Hold",
  "Completed",
  "Cancelled",
];

export const projectPriorityEnum = ["Low", "Medium", "High", "Urgent"];

export const createProjectSchema = z.object({
  client: z
    .string({ required_error: "Client ID is required" })
    .regex(objectIdRegex, "Invalid Client ID format"),
  title: z
    .string({ required_error: "Project title is required" })
    .trim()
    .min(1, "Title cannot be empty")
    .max(180, "Title cannot exceed 180 characters"),
  description: z.string().trim().optional().default(""),
  budget: z.coerce.number().min(0, "Budget cannot be negative").default(0),
  agreedAmount: z.coerce
    .number()
    .min(0, "Agreed amount cannot be negative")
    .optional(),
  startDate: z.coerce.date().optional(),
  deadline: z.coerce.date().optional(),
  status: z.enum(projectStatusEnum).default("Planning"),
  priority: z.enum(projectPriorityEnum).default("Medium"),
  progress: z.coerce
    .number()
    .min(0, "Progress must be between 0 and 100")
    .max(100, "Progress must be between 0 and 100")
    .default(0),
});

export const updateProjectSchema = createProjectSchema.partial();
