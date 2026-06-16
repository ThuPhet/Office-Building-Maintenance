import { apiClient } from '@/shared/lib/api-client';
import { toQueryString } from '@/shared/lib/query-string';

import type {
  ManagerAllRequestsParams,
  ManagerAllRequestsResponse
} from '../types/manager-requests.types';

export function listManagerAllRequests(params: ManagerAllRequestsParams) {
  return apiClient<ManagerAllRequestsResponse>(
    `/manager/requests${toQueryString(params)}`
  );
}
