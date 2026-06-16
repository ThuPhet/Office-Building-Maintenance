import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createRequest } from '../api/requests.api';
import type { CreateRequestInput } from '../types/request.types';

export function useCreateRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRequestInput) => createRequest(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['employee-requests'] });
    }
  });
}
