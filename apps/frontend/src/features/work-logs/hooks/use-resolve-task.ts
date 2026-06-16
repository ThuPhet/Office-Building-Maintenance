import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  technicianTaskDetailQueryKey
} from '@/features/requests/hooks/use-my-task-detail';
import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';
import { resolveTask } from '../api/work-logs.api';
import type {
  ResolveTaskPayload,
  WorkLogMutationInput
} from '../types/work-log.types';

export function useResolveTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      requestId
    }: WorkLogMutationInput<ResolveTaskPayload>) =>
      resolveTask(requestId, payload),
    onSuccess: async (
      updatedRequest: TechnicianTaskDetail,
      variables: WorkLogMutationInput<ResolveTaskPayload>
    ) => {
      queryClient.setQueryData(
        technicianTaskDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await queryClient.invalidateQueries({ queryKey: ['technician-tasks'] });
    }
  });
}
