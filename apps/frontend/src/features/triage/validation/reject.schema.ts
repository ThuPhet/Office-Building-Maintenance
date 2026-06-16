import { z } from 'zod';

export const rejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Reason must be at least 5 characters.')
    .max(1000, 'Reason must be 1000 characters or fewer.')
});

export type RejectFormValues = z.infer<typeof rejectSchema>;
