import { useQuery } from '@tanstack/react-query';

import { getTechnicianProfile } from '../api/technicians.api';

export const technicianProfileQueryKey = (id: string) => [
  'technician-profile',
  id
];

export function useTechnicianProfile(id: string | undefined) {
  return useQuery({
    queryKey: technicianProfileQueryKey(id ?? ''),
    queryFn: () => getTechnicianProfile(id ?? ''),
    enabled: Boolean(id),
    refetchOnWindowFocus: false
  });
}
