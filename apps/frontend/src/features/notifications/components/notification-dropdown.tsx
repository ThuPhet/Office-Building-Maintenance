import type { RoleCode } from '@/shared/constants/roles';
import { Button } from '@/shared/ui';
import { NotificationEmptyState } from './notification-empty-state';
import { NotificationListItem } from './notification-list-item';
import type { NotificationItem } from '../types/notification.types';

interface NotificationDropdownProps {
  isLoading: boolean;
  items: NotificationItem[];
  role: RoleCode;
  unreadCount: number;
  isMarkingAllRead?: boolean;
  onMarkAllRead: () => void;
  onOpenItem: (item: NotificationItem) => void;
  onViewAll: () => void;
}

export function NotificationDropdown({
  isLoading,
  isMarkingAllRead = false,
  items,
  onMarkAllRead,
  onOpenItem,
  onViewAll,
  role,
  unreadCount
}: NotificationDropdownProps) {
  return (
    <div className="notification-dropdown" role="menu">
      <div className="notification-dropdown__header">
        <div>
          <strong>Notifications</strong>
          <span>{unreadCount} unread</span>
        </div>
        <Button
          disabled={unreadCount === 0}
          isLoading={isMarkingAllRead}
          onClick={onMarkAllRead}
          type="button"
          variant="ghost"
        >
          Mark all
        </Button>
      </div>
      <div className="notification-dropdown__list">
        {isLoading ? <span className="muted-text">Loading updates...</span> : null}
        {!isLoading && items.length === 0 ? (
          <NotificationEmptyState status="unread" />
        ) : null}
        {!isLoading
          ? items.map((item) => (
              <NotificationListItem
                compact
                item={item}
                key={item.id}
                onOpen={onOpenItem}
              />
            ))
          : null}
      </div>
      {role === 'TECHNICIAN' ? (
        <button
          className="notification-dropdown__view-all"
          onClick={onViewAll}
          type="button"
        >
          View all
        </button>
      ) : null}
    </div>
  );
}
