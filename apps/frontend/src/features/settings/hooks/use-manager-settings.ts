import { useQuery } from '@tanstack/react-query';

import { getManagerSettings } from '../api/settings.api';

export const managerSettingsQueryKey = ['manager-settings'];

export function useManagerSettings() {
  return useQuery({
    queryKey: managerSettingsQueryKey,
    queryFn: getManagerSettings,
    refetchOnWindowFocus: false
  });
}
