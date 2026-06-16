import type { NotificationReadStatus } from '../types/notification.types';

interface NotificationEmptyStateProps {
  status: NotificationReadStatus;
}

export function NotificationEmptyState({ status }: NotificationEmptyStateProps) {
  const copy = {
    all: 'No notifications yet.',
    unread: 'No unread notifications.',
    read: 'No read notifications.'
  }[status];

  return (
    <div className="notification-empty-state">
      <strong>{copy}</strong>
      <span>Updates for visible requests will appear here.</span>
    </div>
  );
}
