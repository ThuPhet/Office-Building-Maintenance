import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  managerRequestDetailQueryKey
} from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { closeRequest } from '../api/closeout.api';
import type {
  CloseoutMutationInput,
  CloseRequestPayload
} from '../types/closeout.types';

export function useCloseRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      requestId
    }: CloseoutMutationInput<CloseRequestPayload>) =>
      closeRequest(requestId, payload),
    onSuccess: async (
      updatedRequest: ManagerRequestDetail,
      variables: CloseoutMutationInput<CloseRequestPayload>
    ) => {
      queryClient.setQueryData(
        managerRequestDetailQueryKey(variables.requestId),
        updatedRequest
      );
      await queryClient.invalidateQueries({ queryKey: ['manager-queue'] });
    }
  });
}
