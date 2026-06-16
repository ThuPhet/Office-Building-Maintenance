import { useQuery } from '@tanstack/react-query';

import { getManagerReports } from '../api/reports.api';
import type { ManagerReportsParams } from '../types/reports.types';

export const managerReportsQueryKey = (params: ManagerReportsParams) => [
  'manager-reports',
  params
];

export function useManagerReports(params: ManagerReportsParams) {
  return useQuery({
    queryKey: managerReportsQueryKey(params),
    queryFn: () => getManagerReports(params),
    refetchOnWindowFocus: false
  });
}
