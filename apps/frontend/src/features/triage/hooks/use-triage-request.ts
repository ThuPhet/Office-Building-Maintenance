import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  managerRequestDetailQueryKey
} from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import {
  triageRequest,
  type TriageRequestPayload
} from '../api/triage.api';

interface TriageMutationInput {
  requestId: string;
  payload: TriageRequestPayload;
}

export function useTriageRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId, payload }: TriageMutationInput) =>
      triageRequest(requestId, payload),
    onSuccess: async (
      updatedRequest: ManagerRequestDetail,
      variables: TriageMutationInput
    ) => {
      queryClient.setQueryData(
        managerRequestDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await queryClient.invalidateQueries({ queryKey: ['manager-queue'] });
    }
  });
}
