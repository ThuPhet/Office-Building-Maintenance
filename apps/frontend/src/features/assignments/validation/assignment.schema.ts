import { z } from 'zod';

export const assignSchema = z.object({
  technicianId: z.coerce.number().int().min(1, 'Technician is required.'),
  assignmentNote: z
    .string()
    .max(500, 'Assignment note must be 500 characters or fewer.')
    .optional()
});

export const reassignSchema = z.object({
  technicianId: z.coerce.number().int().min(1, 'Technician is required.'),
  reason: z
    .string()
    .trim()
    .min(5, 'Reason must be at least 5 characters.')
    .max(1000, 'Reason must be 1000 characters or fewer.')
});

export type AssignFormValues = z.infer<typeof assignSchema>;
export type ReassignFormValues = z.infer<typeof reassignSchema>;
