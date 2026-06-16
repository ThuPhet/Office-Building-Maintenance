import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateProfile } from '@/features/auth/api/auth.api';
import { useAuthStore } from '@/features/auth/state/auth.store';
import type { UpdateProfileInput } from '@/features/auth/types/auth.types';
import { myTechnicianProfileQueryKey } from '@/features/technicians/hooks/use-my-technician-profile';

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: (body: UpdateProfileInput) => updateProfile(body),
    onSuccess: async (user) => {
      if (accessToken) {
        setSession(accessToken, user);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
        queryClient.invalidateQueries({ queryKey: myTechnicianProfileQueryKey })
      ]);
    }
  });
}
