import { useQuery } from '@tanstack/react-query';

import { listManagerQueue } from '../api/requests.api';
import type { ManagerQueueParams } from '../types/request.types';

export const managerQueueQueryKey = (params: ManagerQueueParams) => [
  'manager-queue',
  params
];

export function useManagerQueue(params: ManagerQueueParams) {
  return useQuery({
    queryKey: managerQueueQueryKey(params),
    queryFn: () => listManagerQueue(params),
    placeholderData: (previous) => previous,
    refetchOnWindowFocus: false
  });
}
