import { Badge, Button } from '@/shared/ui';
import { getNotificationPresentation } from '@/shared/constants/notifications';
import { formatDateTime } from '@/shared/lib/format';
import type { NotificationItem } from '../types/notification.types';

interface NotificationListItemProps {
  item: NotificationItem;
  compact?: boolean;
  isMarkingRead?: boolean;
  onMarkRead?: (item: NotificationItem) => void;
  onOpen?: (item: NotificationItem) => void;
}

export function NotificationListItem({
  compact = false,
  isMarkingRead = false,
  item,
  onMarkRead,
  onOpen
}: NotificationListItemProps) {
  const presentation = getNotificationPresentation(item.notificationType);

  return (
    <article
      className={`notification-item ${presentation.accentClass}${
        item.isRead ? ' is-read' : ' is-unread'
      }${compact ? ' notification-item--compact' : ''}`}
    >
      <button
        className="notification-item__content"
        onClick={() => onOpen?.(item)}
        type="button"
      >
        <span className="notification-item__dot" aria-hidden="true" />
        <span className="notification-item__body">
          <span className="notification-item__header">
            <strong>{item.title ?? 'Notification update'}</strong>
            <Badge variant={presentation.badgeVariant}>
              {presentation.label}
            </Badge>
          </span>
          {item.message ? <span>{item.message}</span> : null}
          <small>{formatDateTime(item.createdAt)}</small>
        </span>
      </button>
      {!compact && !item.isRead && onMarkRead ? (
        <Button
          isLoading={isMarkingRead}
          onClick={() => onMarkRead(item)}
          type="button"
          variant="ghost"
        >
          Mark as read
        </Button>
      ) : null}
    </article>
  );
}
