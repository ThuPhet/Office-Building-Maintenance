import { useQuery } from '@tanstack/react-query';

import { getCurrentUser } from '@/features/auth/api/auth.api';
import { useAuthStore } from '@/features/auth/state/auth.store';

export function useCurrentUser() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: getCurrentUser,
    enabled: Boolean(accessToken)
  });
}
