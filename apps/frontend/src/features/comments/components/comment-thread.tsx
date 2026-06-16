import { useState } from 'react';

import { ApiClientError } from '@/shared/lib/api-client';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';
import { CommentComposer } from './comment-composer';
import { CommentEmptyState } from './comment-empty-state';
import { CommentItem } from './comment-item';
import { usePostComment } from '../hooks/use-post-comment';
import { useRequestComments } from '../hooks/use-request-comments';
import type { RequestComment } from '../types/comment.types';

interface CommentThreadProps {
  requestId: string;
}

export function CommentThread({ requestId }: CommentThreadProps) {
  const commentsQuery = useRequestComments(requestId);
  const postComment = usePostComment();
  const [replyTarget, setReplyTarget] = useState<RequestComment | null>(null);
  const comments = commentsQuery.data?.items ?? [];

  async function submitComment(content: string) {
    await postComment.mutateAsync({
      requestId,
      payload: {
        content,
        parentCommentId: replyTarget?.id
      }
    });
    setReplyTarget(null);
  }

  if (commentsQuery.isLoading) {
    return <LoadingSkeleton lines={4} />;
  }

  if (commentsQuery.isError) {
    const description =
      commentsQuery.error instanceof ApiClientError
        ? commentsQuery.error.message
        : 'Comments could not be loaded.';

    return (
      <ErrorState
        action={
          <Button onClick={() => void commentsQuery.refetch()} type="button">
            Retry
          </Button>
        }
        description={description}
        title="Unable to load comments"
      />
    );
  }

  return (
    <div className="comment-thread">
      {comments.length === 0 ? <CommentEmptyState /> : null}

      {comments.length > 0 ? (
        <ol className="comment-list">
          {comments.map((comment) => (
            <li className="comment-thread__group" key={comment.id}>
              <ol className="comment-list">
                <CommentItem comment={comment} onReply={setReplyTarget} />
                {comment.replies.map((reply) => (
                  <CommentItem comment={reply} depth={1} key={reply.id} />
                ))}
              </ol>
            </li>
          ))}
        </ol>
      ) : null}

      <CommentComposer
        isSubmitting={postComment.isPending}
        onCancelReply={() => setReplyTarget(null)}
        onSubmit={submitComment}
        parentAuthorName={replyTarget?.author.fullName}
        submitLabel={replyTarget ? 'Post reply' : 'Post comment'}
      />
      {postComment.isError ? (
        <p className="inline-error">
          {postComment.error instanceof Error
            ? postComment.error.message
            : 'Comment could not be posted.'}
        </p>
      ) : null}
    </div>
  );
}
