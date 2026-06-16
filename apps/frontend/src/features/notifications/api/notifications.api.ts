import { apiClient } from '@/shared/lib/api-client';

import type {
  MarkAllNotificationsReadResponse,
  NotificationItem,
  NotificationPreferences,
  NotificationListParams,
  NotificationListResponse,
  UpdateNotificationPreferencesInput
} from '../types/notification.types';

export function listNotifications(params: NotificationListParams = {}) {
  return apiClient<NotificationListResponse>(
    `/notifications${toQueryString(params)}`
  );
}

export function markNotificationRead(id: string) {
  return apiClient<NotificationItem>(`/notifications/${id}/read`, {
    method: 'POST'
  });
}

export function markAllNotificationsRead() {
  return apiClient<MarkAllNotificationsReadResponse>('/notifications/read-all', {
    method: 'POST'
  });
}

export function getNotificationPreferences() {
  return apiClient<NotificationPreferences>('/notifications/preferences');
}

export function updateNotificationPreferences(
  body: UpdateNotificationPreferencesInput
) {
  return apiClient<NotificationPreferences>('/notifications/preferences', {
    method: 'PATCH',
    body: JSON.stringify(body)
  });
}

function toQueryString(params: NotificationListParams) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  return query ? `?${query}` : '';
}
