import { useQuery } from '@tanstack/react-query';

import { getMyTechnicianProfile } from '../api/technicians.api';

export const myTechnicianProfileQueryKey = ['technician-profile', 'me'];

export function useMyTechnicianProfile() {
  return useQuery({
    queryKey: myTechnicianProfileQueryKey,
    queryFn: getMyTechnicianProfile,
    refetchOnWindowFocus: false
  });
}
