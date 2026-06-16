import { useMutation, useQueryClient } from '@tanstack/react-query';

import { markNotificationRead } from '../api/notifications.api';

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });
}
