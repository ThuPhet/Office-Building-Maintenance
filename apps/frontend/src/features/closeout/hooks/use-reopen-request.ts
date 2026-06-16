import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  managerRequestDetailQueryKey
} from '@/features/requests/hooks/use-manager-request-detail';
import {
  technicianTaskDetailQueryKey
} from '@/features/requests/hooks/use-my-task-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { reopenRequest } from '../api/closeout.api';
import type {
  CloseoutMutationInput,
  ReopenRequestPayload
} from '../types/closeout.types';

export function useReopenRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      requestId
    }: CloseoutMutationInput<ReopenRequestPayload>) =>
      reopenRequest(requestId, payload),
    onSuccess: async (
      updatedRequest: ManagerRequestDetail,
      variables: CloseoutMutationInput<ReopenRequestPayload>
    ) => {
      queryClient.setQueryData(
        managerRequestDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['manager-queue'] }),
        queryClient.invalidateQueries({ queryKey: ['employee-requests'] }),
        queryClient.invalidateQueries({
          queryKey: technicianTaskDetailQueryKey(variables.requestId)
        }),
        queryClient.invalidateQueries({ queryKey: ['technician-tasks'] })
      ]);
    }
  });
}
