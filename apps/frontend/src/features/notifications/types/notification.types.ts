export type NotificationReadStatus = 'all' | 'read' | 'unread';

export interface NotificationItem {
  id: string;
  notificationType?: string;
  title?: string;
  message?: string;
  requestId?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface NotificationListParams {
  status?: NotificationReadStatus;
  page?: number;
  pageSize?: number;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface MarkAllNotificationsReadResponse {
  updatedCount: number;
}

export interface NotificationEventGroups {
  newMaintenanceRequests: boolean;
  taskAssigned: boolean;
  taskCompletion: boolean;
  systemAnnouncements: boolean;
}

export interface NotificationPreferences {
  newTaskAssigned: boolean;
  taskUpdates: boolean;
  overdueAlerts: boolean;
  weeklySummaryEmails: boolean;
  eventGroups: NotificationEventGroups;
}

export type LegacyNotificationPreferenceKey = keyof Omit<
  NotificationPreferences,
  'eventGroups'
>;

export type UpdateNotificationPreferencesInput = Partial<
  Omit<NotificationPreferences, 'eventGroups'>
> & {
  eventGroups?: Partial<NotificationEventGroups>;
};
