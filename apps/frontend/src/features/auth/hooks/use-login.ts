import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';

import { login } from '@/features/auth/api/auth.api';
import { useAuthStore } from '@/features/auth/state/auth.store';
import type { LoginRequest } from '@/features/auth/types/auth.types';
import { resolvePostLoginPath } from '@/shared/constants/role-navigation';

export function useLogin() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation({
    mutationFn: (body: LoginRequest) => login(body),
    onSuccess: async (response) => {
      setSession(response.accessToken, response.user);
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });

      navigate(resolvePostLoginPath(response.user.role, location.state), {
        replace: true
      });
    }
  });
}
