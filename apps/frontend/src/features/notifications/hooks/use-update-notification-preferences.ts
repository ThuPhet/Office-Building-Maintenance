import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateNotificationPreferences } from '../api/notifications.api';
import { notificationPreferencesQueryKey } from './use-notification-preferences';
import type { UpdateNotificationPreferencesInput } from '../types/notification.types';

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpdateNotificationPreferencesInput) =>
      updateNotificationPreferences(body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: notificationPreferencesQueryKey
      });
    }
  });
}
