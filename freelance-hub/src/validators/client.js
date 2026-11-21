import { z } from "zod";

export const createClientSchema = z.object({
  name: z
    .string({ required_error: "Name is required" })
    .trim()
    .min(1, "Name cannot be empty")
    .max(120, "Name cannot exceed 120 characters"),
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  phone: z.string().trim().optional().default(""),
  companyName: z.string().trim().optional().default(""),
  contactDetails: z
    .object({
      address: z.string().trim().optional().default(""),
      website: z.string().trim().optional().default(""),
    })
    .optional()
    .default({}),
  notes: z.string().trim().optional().default(""),
});

export const updateClientSchema = createClientSchema.partial();
