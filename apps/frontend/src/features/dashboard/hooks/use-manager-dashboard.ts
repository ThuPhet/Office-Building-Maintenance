import { useQuery } from '@tanstack/react-query';

import { getManagerDashboard } from '../api/dashboard.api';
import type { ManagerDashboardParams } from '../types/dashboard.types';

export const managerDashboardQueryKey = (params: ManagerDashboardParams) => [
  'manager-dashboard',
  params
];

export function useManagerDashboard(params: ManagerDashboardParams) {
  return useQuery({
    queryKey: managerDashboardQueryKey(params),
    queryFn: () => getManagerDashboard(params),
    refetchOnWindowFocus: true
  });
}
