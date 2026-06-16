import { useQuery } from '@tanstack/react-query';

import { listMyRequests } from '../api/requests.api';
import type { RequestListParams } from '../types/request.types';

export function useMyRequests(params: RequestListParams) {
  return useQuery({
    queryKey: ['employee-requests', params],
    queryFn: () => listMyRequests(params)
  });
}
