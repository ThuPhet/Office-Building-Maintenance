import { useMutation, useQueryClient } from '@tanstack/react-query';

import { rejectRegistration } from '@/features/registration/api/registration.api';

interface RejectRegistrationInput {
  id: string;
  reason: string;
}

export function useRejectRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: RejectRegistrationInput) =>
      rejectRegistration(id, reason),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['registrations'] });
    }
  });
}
