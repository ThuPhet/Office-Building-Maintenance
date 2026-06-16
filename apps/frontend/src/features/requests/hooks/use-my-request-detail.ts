import { useQuery } from '@tanstack/react-query';

import { getMyRequest } from '../api/requests.api';

export function useMyRequestDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['employee-requests', id],
    queryFn: () => getMyRequest(id ?? ''),
    enabled: Boolean(id)
  });
}
