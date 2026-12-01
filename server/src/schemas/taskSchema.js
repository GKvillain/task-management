import { z } from "zod";

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(100, "Title must not exceed 100 characters"),

  description: z
    .string()
    .max(500, "Description must not exceed 500 characters")
    .nullable()
    .optional(),

  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).optional(),

  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),

  dueDate: z.string().datetime({ offset: true }).nullable().optional(),

  categoryId: z.coerce.number().int().positive().nullable().optional(),
});

export const updateTaskSchema = createTaskSchema.partial();
