import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  managerRequestDetailQueryKey
} from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { rejectRequest } from '../api/reject.api';

interface RejectMutationInput {
  requestId: string;
  reason: string;
}

export function useRejectRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId, reason }: RejectMutationInput) =>
      rejectRequest(requestId, reason),
    onSuccess: async (
      updatedRequest: ManagerRequestDetail,
      variables: RejectMutationInput
    ) => {
      queryClient.setQueryData(
        managerRequestDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await queryClient.invalidateQueries({ queryKey: ['manager-queue'] });
    }
  });
}
