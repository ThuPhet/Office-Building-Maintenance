import { z } from 'zod';

const optionalCloseNote = z.preprocess(
  (value) => {
    if (typeof value !== 'string') {
      return value;
    }

    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  },
  z
    .string()
    .min(5, 'Closing note must be empty or at least 5 characters.')
    .max(1000, 'Closing note must be 1000 characters or fewer.')
    .optional()
);

export const closeRequestSchema = z.object({
  closingNote: optionalCloseNote
});

export const reopenRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Reason must be at least 5 characters.')
    .max(1000, 'Reason must be 1000 characters or fewer.')
});

export type CloseRequestFormValues = z.infer<typeof closeRequestSchema>;
export type ReopenRequestFormValues = z.infer<typeof reopenRequestSchema>;
