import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { NotificationEmptyState } from '@/features/notifications/components/notification-empty-state';
import { NotificationFilterTabs } from '@/features/notifications/components/notification-filter-tabs';
import { NotificationListItem } from '@/features/notifications/components/notification-list-item';
import { useMarkAllNotificationsRead } from '@/features/notifications/hooks/use-mark-all-notifications-read';
import { useMarkNotificationRead } from '@/features/notifications/hooks/use-mark-notification-read';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';
import { useUnreadCount } from '@/features/notifications/hooks/use-unread-count';
import type {
  NotificationItem,
  NotificationReadStatus
} from '@/features/notifications/types/notification.types';
import { getNotificationDeepLink } from '@/shared/lib/notification-routing';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';

const PAGE_SIZE = 5;

export function TechnicianNotificationsPage() {
  const [status, setStatus] = useState<NotificationReadStatus>('unread');
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const notificationsQuery = useNotifications({
    status,
    page,
    pageSize: PAGE_SIZE
  });
  const unreadCountQuery = useUnreadCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const data = notificationsQuery.data;

  async function handleOpen(item: NotificationItem) {
    await markRead.mutateAsync(item.id);
    const route = getNotificationDeepLink('TECHNICIAN', item);

    if (route) {
      navigate(route);
    }
  }

  async function handleMarkRead(item: NotificationItem) {
    await markRead.mutateAsync(item.id);
  }

  function handleStatusChange(nextStatus: NotificationReadStatus) {
    setStatus(nextStatus);
    setPage(1);
  }

  return (
    <section className="feature-page technician-notifications-page">
      <div className="feature-page__header">
        <div>
          <h2>Notifications Center</h2>
          <p>Stay updated with task updates, comments, and manager decisions.</p>
        </div>
        <Button
          disabled={(unreadCountQuery.data ?? 0) === 0}
          isLoading={markAllRead.isPending}
          onClick={() => markAllRead.mutate()}
          type="button"
          variant="secondary"
        >
          Mark all as read
        </Button>
      </div>

      <div className="notification-summary-strip">
        <span>{unreadCountQuery.data ?? 0} unread updates</span>
        <span>{data?.meta.total ?? 0} notifications in this view</span>
      </div>

      <NotificationFilterTabs
        onChange={handleStatusChange}
        unreadCount={unreadCountQuery.data}
        value={status}
      />

      {notificationsQuery.isLoading ? <LoadingSkeleton lines={6} /> : null}

      {notificationsQuery.isError ? (
        <ErrorState
          action={
            <Button onClick={() => void notificationsQuery.refetch()} type="button">
              Retry
            </Button>
          }
          description="Notifications could not be loaded."
          title="Unable to load notifications"
        />
      ) : null}

      {!notificationsQuery.isLoading && !notificationsQuery.isError ? (
        <div className="notification-list">
          {data && data.items.length === 0 ? (
            <NotificationEmptyState status={status} />
          ) : null}
          {data?.items.map((item) => (
            <NotificationListItem
              isMarkingRead={markRead.isPending}
              item={item}
              key={item.id}
              onMarkRead={handleMarkRead}
              onOpen={handleOpen}
            />
          ))}
        </div>
      ) : null}

      {data ? (
        <div className="pagination-bar">
          <span>
            Page {data.meta.page} of {data.meta.totalPages}
          </span>
          <div>
            <Button
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              type="button"
              variant="ghost"
            >
              Previous
            </Button>
            <Button
              disabled={page >= data.meta.totalPages}
              onClick={() => setPage((value) => value + 1)}
              type="button"
              variant="ghost"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
