import { useQuery } from '@tanstack/react-query';

import { getMyTask } from '../api/requests.api';

export const technicianTaskDetailQueryKey = (requestId: string) => [
  'technician-task',
  requestId
];

export function useMyTaskDetail(requestId?: string) {
  return useQuery({
    enabled: Boolean(requestId),
    queryKey: technicianTaskDetailQueryKey(requestId ?? ''),
    queryFn: () => getMyTask(requestId ?? ''),
    refetchOnWindowFocus: true
  });
}
