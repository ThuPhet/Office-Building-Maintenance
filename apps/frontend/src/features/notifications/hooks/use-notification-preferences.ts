import { useQuery } from '@tanstack/react-query';

import { getNotificationPreferences } from '../api/notifications.api';

export const notificationPreferencesQueryKey = [
  'notifications',
  'preferences'
];

export function useNotificationPreferences() {
  return useQuery({
    queryKey: notificationPreferencesQueryKey,
    queryFn: getNotificationPreferences,
    refetchOnWindowFocus: false
  });
}
