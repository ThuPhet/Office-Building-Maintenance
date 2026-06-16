import { z } from 'zod';

export const triageSchema = z.object({
  categoryId: z.coerce.number().int().min(1, 'Category is required.'),
  priorityId: z.coerce.number().int().min(1, 'Priority is required.'),
  dueAt: z
    .string()
    .min(1, 'Due date is required.')
    .refine((value) => {
      const dueAt = new Date(value);

      return Number.isFinite(dueAt.getTime()) && dueAt.getTime() > Date.now();
    }, 'Due date must be in the future.'),
  note: z.string().max(500, 'Note must be 500 characters or fewer.').optional()
});

export type TriageFormValues = z.infer<typeof triageSchema>;
