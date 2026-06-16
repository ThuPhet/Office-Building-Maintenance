import { useQuery } from '@tanstack/react-query';

import { listRequestComments } from '../api/comments.api';

export const requestCommentsQueryKey = (requestId: string) => [
  'request-comments',
  requestId
];

export function useRequestComments(requestId?: string) {
  return useQuery({
    enabled: Boolean(requestId),
    queryKey: requestCommentsQueryKey(requestId ?? ''),
    queryFn: () => listRequestComments(requestId ?? ''),
    refetchOnWindowFocus: true
  });
}
