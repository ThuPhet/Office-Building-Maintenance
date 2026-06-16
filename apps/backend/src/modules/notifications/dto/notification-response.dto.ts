export interface NotificationDto {
  id: string;
  notificationType?: string;
  title?: string;
  message?: string;
  requestId?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface NotificationListResponseDto {
  items: NotificationDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface MarkAllNotificationsReadResponseDto {
  updatedCount: number;
}
