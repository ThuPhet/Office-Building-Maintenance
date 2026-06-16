import { useMutation } from '@tanstack/react-query';

import { exportManagerSystemData } from '../api/settings.api';

export function useExportManagerSystemData() {
  return useMutation({
    mutationFn: exportManagerSystemData
  });
}
