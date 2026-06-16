import { useQuery } from '@tanstack/react-query';

import { getRegistrationRequest } from '@/features/registration/api/registration.api';

export function useRegistrationDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['registrations', id],
    queryFn: () => getRegistrationRequest(id ?? ''),
    enabled: Boolean(id)
  });
}
