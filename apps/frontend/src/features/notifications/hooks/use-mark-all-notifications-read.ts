import { useMutation, useQueryClient } from '@tanstack/react-query';

import { markAllNotificationsRead } from '../api/notifications.api';

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });
}
