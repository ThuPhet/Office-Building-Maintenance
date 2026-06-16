import { apiClient, apiClientBlob } from '@/shared/lib/api-client';

import type {
  ManagerAppearancePreferences,
  ManagerSettings,
  UpdateManagerAppearanceInput,
  UpdateSystemConfigurationInput
} from '../types/settings.types';

export function getManagerSettings() {
  return apiClient<ManagerSettings>('/manager/settings');
}

export function updateSystemConfiguration(
  body: UpdateSystemConfigurationInput
) {
  return apiClient<ManagerSettings['systemConfiguration']>(
    '/manager/settings/system-configuration',
    {
      method: 'PATCH',
      body: JSON.stringify(body)
    }
  );
}

export function updateManagerAppearance(body: UpdateManagerAppearanceInput) {
  return apiClient<ManagerAppearancePreferences>('/manager/settings/appearance', {
    method: 'PATCH',
    body: JSON.stringify(body)
  });
}

export function exportManagerSystemData() {
  return apiClientBlob('/manager/settings/export');
}
