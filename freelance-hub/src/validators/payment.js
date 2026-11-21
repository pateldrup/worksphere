import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const paymentTypeEnum = ["Advance", "Milestone", "Final", "Other"];

/** Helper to validate date is not in future (allowing all hours of today) */
const isNotFutureDate = (d) => {
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return d <= endOfToday;
};

export const createPaymentSchema = z.object({
  project: z
    .string({ required_error: "Project ID is required" })
    .regex(objectIdRegex, "Invalid Project ID format"),
  client: z
    .string()
    .regex(objectIdRegex, "Invalid Client ID format")
    .optional(),
  amount: z.coerce
    .number({ required_error: "Payment amount is required" })
    .positive("Payment amount must be greater than 0"),
  type: z.enum(paymentTypeEnum).default("Milestone"),
  date: z.coerce
    .date()
    .refine(isNotFutureDate, "Payment date cannot be in the future")
    .default(() => new Date()),
  method: z.string().trim().optional().default(""),
  note: z.string().trim().optional().default(""),
});

export const recordPaymentSchema = z.object({
  amount: z.coerce
    .number({ required_error: "Payment amount is required" })
    .positive("Payment amount must be greater than 0"),
  type: z.enum(paymentTypeEnum).default("Milestone"),
  date: z.coerce
    .date()
    .refine(isNotFutureDate, "Payment date cannot be in the future")
    .default(() => new Date()),
  method: z.string().trim().optional().default(""),
  note: z.string().trim().optional().default(""),
});

export const updatePaymentSchema = recordPaymentSchema.partial().extend({
  project: z.string().regex(objectIdRegex).optional(),
  client: z.string().regex(objectIdRegex).optional(),
});
