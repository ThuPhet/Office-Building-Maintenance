import { useQuery } from '@tanstack/react-query';

import { listTechnicians } from '../api/technicians.api';
import type { TechnicianListParams } from '../types/technician.types';

export const techniciansQueryKey = (params: TechnicianListParams) => [
  'technicians',
  params
];

export function useTechnicians(params: TechnicianListParams) {
  return useQuery({
    queryKey: techniciansQueryKey(params),
    queryFn: () => listTechnicians(params),
    placeholderData: (previous) => previous,
    refetchOnWindowFocus: false
  });
}
