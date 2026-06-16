import { useQuery } from '@tanstack/react-query';

import { listPriorities } from '../api/master-data.api';

export function usePriorities() {
  return useQuery({
    queryKey: ['master-data', 'priorities'],
    queryFn: listPriorities,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });
}
