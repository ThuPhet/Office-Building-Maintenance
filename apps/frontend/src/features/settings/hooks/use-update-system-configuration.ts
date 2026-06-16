import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateSystemConfiguration } from '../api/settings.api';
import { managerSettingsQueryKey } from './use-manager-settings';
import type { UpdateSystemConfigurationInput } from '../types/settings.types';

export function useUpdateSystemConfiguration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpdateSystemConfigurationInput) =>
      updateSystemConfiguration(body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: managerSettingsQueryKey });
    }
  });
}
