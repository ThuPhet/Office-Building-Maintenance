import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateManagerAppearance } from '../api/settings.api';
import { managerSettingsQueryKey } from './use-manager-settings';
import type { UpdateManagerAppearanceInput } from '../types/settings.types';

export function useUpdateManagerAppearance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpdateManagerAppearanceInput) =>
      updateManagerAppearance(body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: managerSettingsQueryKey });
    }
  });
}
