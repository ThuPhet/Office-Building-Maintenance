import { useQuery } from '@tanstack/react-query';

import { listManagerAllRequests } from '../api/manager-requests.api';
import type { ManagerAllRequestsParams } from '../types/manager-requests.types';

export const managerAllRequestsQueryKey = (
  params: ManagerAllRequestsParams
) => ['manager-all-requests', params];

export function useManagerAllRequests(params: ManagerAllRequestsParams) {
  return useQuery({
    queryKey: managerAllRequestsQueryKey(params),
    queryFn: () => listManagerAllRequests(params),
    placeholderData: (previous) => previous,
    refetchOnWindowFocus: false
  });
}
