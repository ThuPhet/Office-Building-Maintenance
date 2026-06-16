import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  technicianTaskDetailQueryKey
} from '@/features/requests/hooks/use-my-task-detail';
import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';
import { addWorkLog } from '../api/work-logs.api';
import type {
  AddWorkLogPayload,
  WorkLogMutationInput
} from '../types/work-log.types';

export function useAddWorkLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      requestId
    }: WorkLogMutationInput<AddWorkLogPayload>) =>
      addWorkLog(requestId, payload),
    onSuccess: async (
      updatedRequest: TechnicianTaskDetail,
      variables: WorkLogMutationInput<AddWorkLogPayload>
    ) => {
      queryClient.setQueryData(
        technicianTaskDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await queryClient.invalidateQueries({ queryKey: ['technician-tasks'] });
    }
  });
}
