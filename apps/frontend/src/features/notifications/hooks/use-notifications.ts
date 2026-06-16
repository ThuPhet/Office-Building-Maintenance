import { useQuery } from '@tanstack/react-query';

import { listNotifications } from '../api/notifications.api';
import type { NotificationListParams } from '../types/notification.types';

export const notificationsQueryKey = (params: NotificationListParams = {}) => [
  'notifications',
  params.status ?? 'all',
  params.page ?? 1,
  params.pageSize ?? 20
];

export function useNotifications(params: NotificationListParams = {}) {
  return useQuery({
    queryKey: notificationsQueryKey(params),
    queryFn: () => listNotifications(params),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true
  });
}
