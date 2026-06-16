import { useQuery } from '@tanstack/react-query';

import { listNotifications } from '../api/notifications.api';

export const unreadNotificationsQueryKey = ['notifications', 'unread-count'];

export function useUnreadCount() {
  return useQuery({
    queryKey: unreadNotificationsQueryKey,
    queryFn: () =>
      listNotifications({
        status: 'unread',
        page: 1,
        pageSize: 1
      }),
    select: (response) => response.meta.total,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true
  });
}
