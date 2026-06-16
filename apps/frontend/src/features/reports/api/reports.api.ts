import { apiClient } from '@/shared/lib/api-client';
import { toQueryString } from '@/shared/lib/query-string';

import type { ManagerReports, ManagerReportsParams } from '../types/reports.types';

export function getManagerReports(params: ManagerReportsParams) {
  return apiClient<ManagerReports>(`/manager/reports${toQueryString(params)}`);
}
