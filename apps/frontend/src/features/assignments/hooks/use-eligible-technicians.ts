import { useQuery } from '@tanstack/react-query';

import { listEligibleTechnicians } from '../api/assignments.api';

export const eligibleTechniciansQueryKey = ['eligible-technicians'];

export function useEligibleTechnicians() {
  return useQuery({
    queryKey: eligibleTechniciansQueryKey,
    queryFn: listEligibleTechnicians,
    refetchOnWindowFocus: false
  });
}
