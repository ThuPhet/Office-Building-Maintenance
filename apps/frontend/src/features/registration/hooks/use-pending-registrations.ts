import { useQuery } from '@tanstack/react-query';

import { listPendingRegistrations } from '@/features/registration/api/registration.api';
import type { RegistrationRequestListParams } from '@/features/registration/types/registration.types';

export function usePendingRegistrations(
  params: RegistrationRequestListParams
) {
  return useQuery({
    queryKey: ['registrations', params],
    queryFn: () => listPendingRegistrations(params)
  });
}
