import { apiClient } from '@/shared/lib/api-client';
import { toQueryString } from '@/shared/lib/query-string';

import type {
  ManagerDashboard,
  ManagerDashboardParams
} from '../types/dashboard.types';

export function getManagerDashboard(params: ManagerDashboardParams) {
  return apiClient<ManagerDashboard>(
    `/manager/dashboard${toQueryString(params)}`
  );
}
