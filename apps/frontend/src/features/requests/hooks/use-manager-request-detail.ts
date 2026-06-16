import { useQuery } from '@tanstack/react-query';

import { getManagerRequest } from '../api/requests.api';

export const managerRequestDetailQueryKey = (requestId: string) => [
  'manager-requests',
  requestId
];

export function useManagerRequestDetail(requestId?: string) {
  return useQuery({
    enabled: Boolean(requestId),
    queryKey: managerRequestDetailQueryKey(requestId ?? ''),
    queryFn: () => getManagerRequest(requestId ?? ''),
    refetchOnWindowFocus: false
  });
}
