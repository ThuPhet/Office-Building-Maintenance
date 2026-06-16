import { apiClient } from '@/shared/lib/api-client';

import type {
  PostCommentPayload,
  RequestComment,
  RequestCommentsResponse
} from '../types/comment.types';

export function listRequestComments(requestId: string) {
  return apiClient<RequestCommentsResponse>(
    `/requests/${requestId}/comments?page=1&pageSize=50`
  );
}

export function postRequestComment(
  requestId: string,
  payload: PostCommentPayload
) {
  return apiClient<RequestComment>(`/requests/${requestId}/comments`, {
    method: 'POST',
    body: JSON.stringify({
      content: payload.content,
      parentCommentId: payload.parentCommentId
        ? Number(payload.parentCommentId)
        : undefined
    })
  });
}
