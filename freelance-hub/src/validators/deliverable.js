import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const deliverableStatusEnum = [
  "Pending",
  "Submitted",
  "Approved",
  "Revision Required",
];

export const deliverableLinkSchema = z.object({
  label: z
    .string({ required_error: "Link label is required" })
    .trim()
    .min(1, "Link label cannot be empty"),
  url: z
    .string({ required_error: "Link URL is required" })
    .trim()
    .url("Must be a valid URL (e.g. https://figma.com/...)")
    .refine(
      (val) => /^https?:\/\//i.test(val),
      "Link URL must start with http:// or https://"
    ),
});

export const deliverableHistorySchema = z.object({
  status: z.enum(deliverableStatusEnum),
  note: z.string().trim().optional().default(""),
  changedAt: z.coerce.date().default(() => new Date()),
});

export const createDeliverableSchema = z.object({
  project: z
    .string({ required_error: "Project ID is required" })
    .regex(objectIdRegex, "Invalid Project ID format"),
  title: z
    .string({ required_error: "Deliverable title is required" })
    .trim()
    .min(1, "Title cannot be empty")
    .max(200, "Title cannot exceed 200 characters"),
  description: z.string().trim().optional().default(""),
  submissionDate: z.coerce.date().optional(),
  links: z.array(deliverableLinkSchema).max(10, "Maximum of 10 links allowed").default([]),
  status: z.enum(deliverableStatusEnum).default("Pending"),
  history: z.array(deliverableHistorySchema).default([]),
  note: z.string().trim().optional(),
});

export const updateDeliverableSchema = createDeliverableSchema.partial().extend({
  note: z.string().trim().optional(),
});

export const changeDeliverableStatusSchema = z.object({
  status: z.enum(deliverableStatusEnum, {
    required_error: "Status is required",
  }),
  note: z.string().trim().optional().default(""),
});
