import { useMutation, useQueryClient } from '@tanstack/react-query';

import { approveRegistration } from '@/features/registration/api/registration.api';

export function useApproveRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => approveRegistration(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['registrations'] });
    }
  });
}
