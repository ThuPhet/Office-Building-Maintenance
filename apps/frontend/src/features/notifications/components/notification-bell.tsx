import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import type { RoleCode } from '@/shared/constants/roles';
import { getNotificationDeepLink } from '@/shared/lib/notification-routing';
import { NotificationDropdown } from './notification-dropdown';
import { useMarkAllNotificationsRead } from '../hooks/use-mark-all-notifications-read';
import { useMarkNotificationRead } from '../hooks/use-mark-notification-read';
import { useNotifications } from '../hooks/use-notifications';
import { useUnreadCount } from '../hooks/use-unread-count';
import type { NotificationItem } from '../types/notification.types';

interface NotificationBellProps {
  role: RoleCode;
}

export function NotificationBell({ role }: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const unreadCountQuery = useUnreadCount();
  const unreadListQuery = useNotifications({
    status: 'unread',
    page: 1,
    pageSize: 5
  });
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const unreadCount = unreadCountQuery.data ?? 0;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  async function handleOpenItem(item: NotificationItem) {
    await markRead.mutateAsync(item.id);
    setIsOpen(false);

    const route = getNotificationDeepLink(role, item);

    if (route) {
      navigate(route);
    }
  }

  async function handleMarkAllRead() {
    await markAllRead.mutateAsync();
  }

  return (
    <div className="notification-bell" ref={containerRef}>
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={`Notifications, ${unreadCount} unread`}
        className="notification-bell__button"
        onClick={() => setIsOpen((value) => !value)}
        ref={buttonRef}
        type="button"
      >
        <BellIcon />
        {unreadCount > 0 ? (
          <span className="notification-bell__badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>
      {isOpen ? (
        <NotificationDropdown
          isLoading={unreadListQuery.isLoading}
          isMarkingAllRead={markAllRead.isPending}
          items={unreadListQuery.data?.items ?? []}
          onMarkAllRead={handleMarkAllRead}
          onOpenItem={handleOpenItem}
          onViewAll={() => {
            setIsOpen(false);
            navigate('/technician/notifications');
          }}
          role={role}
          unreadCount={unreadCount}
        />
      ) : null}
    </div>
  );
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      height="22"
      viewBox="0 0 24 24"
      width="22"
    >
      <path
        d="M18 9.7c0-3.1-2.3-5.7-5.2-6.1V2.4a.8.8 0 0 0-1.6 0v1.2C8.3 4 6 6.6 6 9.7v3.1l-1.7 3.1A1.4 1.4 0 0 0 5.5 18h13a1.4 1.4 0 0 0 1.2-2.1L18 12.8V9.7Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M9.6 19.2a2.5 2.5 0 0 0 4.8 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
