import { useQuery } from '@tanstack/react-query';

import { listCategories } from '../api/master-data.api';

export function useCategories() {
  return useQuery({
    queryKey: ['master-data', 'categories'],
    queryFn: listCategories,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });
}
