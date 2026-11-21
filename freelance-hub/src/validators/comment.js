import { z } from "zod";

export const createCommentSchema = z.object({
  content: z
    .string({ required_error: "Comment content is required" })
    .trim()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment cannot exceed 2000 characters"),
  author: z
    .string()
    .trim()
    .max(100, "Author name cannot exceed 100 characters")
    .optional()
    .default("Freelancer"),
});
