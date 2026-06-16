import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  managerRequestDetailQueryKey
} from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { reassignRequest } from '../api/assignments.api';
import type {
  AssignmentMutationInput,
  ReassignRequestPayload
} from '../types/assignment.types';
import { eligibleTechniciansQueryKey } from './use-eligible-technicians';

export function useReassignRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      requestId
    }: AssignmentMutationInput<ReassignRequestPayload>) =>
      reassignRequest(requestId, payload),
    onSuccess: async (
      updatedRequest: ManagerRequestDetail,
      variables: AssignmentMutationInput<ReassignRequestPayload>
    ) => {
      queryClient.setQueryData(
        managerRequestDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['manager-queue'] }),
        queryClient.invalidateQueries({ queryKey: ['manager-requests'] }),
        queryClient.invalidateQueries({ queryKey: eligibleTechniciansQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['technician-tasks'] })
      ]);
    }
  });
}
