import { z } from 'zod';

export const addWorkLogSchema = z.object({
  logNote: z
    .string()
    .trim()
    .min(5, 'Work note must be at least 5 characters.')
    .max(1000, 'Work note must be 1000 characters or fewer.'),
  timeSpentMinutes: z.preprocess(
    (value) => (value === '' || value === undefined ? undefined : Number(value)),
    z
      .number()
      .int('Time spent must be a whole number.')
      .min(0, 'Time spent cannot be negative.')
      .max(24 * 60, 'Time spent cannot exceed 24 hours.')
      .optional()
  ),
  statusTransition: z
    .enum(['START_WORK', 'PUT_ON_HOLD', 'RESUME_WORK'])
    .optional()
});

export const resolveTaskSchema = z.object({
  completionNote: z
    .string()
    .trim()
    .min(5, 'Completion note must be at least 5 characters.')
    .max(2000, 'Completion note must be 2000 characters or fewer.')
});

export type AddWorkLogFormValues = z.infer<typeof addWorkLogSchema>;
export type ResolveTaskFormValues = z.infer<typeof resolveTaskSchema>;
