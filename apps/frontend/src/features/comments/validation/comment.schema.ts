import { z } from 'zod';

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment is required.')
    .max(2000, 'Comment must be 2000 characters or less.')
});

export type CommentFormValues = z.infer<typeof commentSchema>;
