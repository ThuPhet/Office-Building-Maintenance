import { useQuery } from '@tanstack/react-query';

import { listMyTasks } from '../api/requests.api';
import type { TechnicianTaskListParams } from '../types/request.types';

export const technicianTasksQueryKey = (params?: TechnicianTaskListParams) => [
  'technician-tasks',
  params ?? {}
];

export function useMyTasks(params: TechnicianTaskListParams) {
  return useQuery({
    queryKey: technicianTasksQueryKey(params),
    queryFn: () => listMyTasks(params),
    refetchOnWindowFocus: false
  });
}
