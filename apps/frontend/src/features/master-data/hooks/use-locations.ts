import { useQuery } from '@tanstack/react-query';

import { listLocations } from '../api/master-data.api';

export function useLocations() {
  return useQuery({
    queryKey: ['master-data', 'locations'],
    queryFn: listLocations,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });
}
