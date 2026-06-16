import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/state/auth.store';
import { postRequestComment } from '../api/comments.api';
import type {
  PostCommentPayload,
  RequestComment,
  RequestCommentsResponse
} from '../types/comment.types';
import { requestCommentsQueryKey } from './use-request-comments';

interface PostCommentInput {
  requestId: string;
  payload: PostCommentPayload;
}

interface OptimisticContext {
  previous?: RequestCommentsResponse;
}

export function usePostComment() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation<RequestComment, Error, PostCommentInput, OptimisticContext>({
    mutationFn: ({ payload, requestId }) => postRequestComment(requestId, payload),
    onMutate: async ({ payload, requestId }) => {
      const queryKey = requestCommentsQueryKey(requestId);

      await queryClient.cancelQueries({ queryKey });

      const previous =
        queryClient.getQueryData<RequestCommentsResponse>(queryKey);

      if (previous && user) {
        const optimistic = createOptimisticComment(requestId, payload, {
          id: user.id,
          username: user.username,
          fullName: user.fullName
        });

        queryClient.setQueryData<RequestCommentsResponse>(
          queryKey,
          insertOptimisticComment(previous, optimistic)
        );
      }

      return { previous };
    },
    onError: (_error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          requestCommentsQueryKey(variables.requestId),
          context.previous
        );
      }
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({
        queryKey: requestCommentsQueryKey(variables.requestId)
      });
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });
}

function createOptimisticComment(
  requestId: string,
  payload: PostCommentPayload,
  author: RequestComment['author']
): RequestComment {
  const now = new Date().toISOString();

  return {
    id: `temp-${Date.now()}`,
    requestId,
    parentCommentId: payload.parentCommentId,
    author,
    content: payload.content.trim(),
    createdAt: now,
    updatedAt: now,
    isEdited: false,
    replies: [],
    isOptimistic: true
  };
}

function insertOptimisticComment(
  previous: RequestCommentsResponse,
  optimistic: RequestComment
): RequestCommentsResponse {
  if (!optimistic.parentCommentId) {
    return {
      ...previous,
      items: [...previous.items, optimistic],
      meta: {
        ...previous.meta,
        total: previous.meta.total + 1
      }
    };
  }

  return {
    ...previous,
    items: previous.items.map((item) =>
      item.id === optimistic.parentCommentId
        ? { ...item, replies: [...item.replies, optimistic] }
        : item
    ),
    meta: {
      ...previous.meta,
      total: previous.meta.total + 1
    }
  };
}
