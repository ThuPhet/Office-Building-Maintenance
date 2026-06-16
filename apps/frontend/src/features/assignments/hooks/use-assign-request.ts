import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  managerRequestDetailQueryKey
} from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { assignRequest } from '../api/assignments.api';
import type {
  AssignmentMutationInput,
  AssignRequestPayload
} from '../types/assignment.types';
import { eligibleTechniciansQueryKey } from './use-eligible-technicians';

export function useAssignRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      requestId
    }: AssignmentMutationInput<AssignRequestPayload>) =>
      assignRequest(requestId, payload),
    onSuccess: async (
      updatedRequest: ManagerRequestDetail,
      variables: AssignmentMutationInput<AssignRequestPayload>
    ) => {
      queryClient.setQueryData(
        managerRequestDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['manager-queue'] }),
        queryClient.invalidateQueries({ queryKey: eligibleTechniciansQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['technician-tasks'] })
      ]);
    }
  });
}
