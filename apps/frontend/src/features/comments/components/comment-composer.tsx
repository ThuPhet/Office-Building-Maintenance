import { FormEvent, useState } from 'react';

import { Button, Textarea } from '@/shared/ui';
import { commentSchema } from '../validation/comment.schema';

interface CommentComposerProps {
  isSubmitting?: boolean;
  parentAuthorName?: string;
  submitLabel?: string;
  onCancelReply?: () => void;
  onSubmit: (content: string) => Promise<void>;
}

export function CommentComposer({
  isSubmitting = false,
  onCancelReply,
  onSubmit,
  parentAuthorName,
  submitLabel = 'Post comment'
}: CommentComposerProps) {
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = commentSchema.safeParse({ content });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Comment is invalid.');
      return;
    }

    setError(null);
    await onSubmit(parsed.data.content);
    setContent('');
  }

  return (
    <form className="comment-composer" onSubmit={handleSubmit}>
      {parentAuthorName ? (
        <div className="comment-composer__reply-context">
          Replying to {parentAuthorName}
          <button onClick={onCancelReply} type="button">
            Cancel
          </button>
        </div>
      ) : null}
      <Textarea
        errorText={error ?? undefined}
        id={parentAuthorName ? 'reply-comment' : 'new-comment'}
        label={parentAuthorName ? 'Reply' : 'Comment'}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Write a clear update for this request..."
        value={content}
      />
      <div className="comment-composer__actions">
        <Button isLoading={isSubmitting} type="submit">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
