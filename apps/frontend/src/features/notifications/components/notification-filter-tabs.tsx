import type { NotificationReadStatus } from '../types/notification.types';

interface NotificationFilterTabsProps {
  value: NotificationReadStatus;
  unreadCount?: number;
  onChange: (value: NotificationReadStatus) => void;
}

export function NotificationFilterTabs({
  onChange,
  unreadCount,
  value
}: NotificationFilterTabsProps) {
  const tabs: Array<{ label: string; value: NotificationReadStatus }> = [
    { label: 'All Notifications', value: 'all' },
    { label: `Unread${unreadCount ? ` (${unreadCount})` : ''}`, value: 'unread' },
    { label: 'Read', value: 'read' }
  ];

  return (
    <div aria-label="Notification filter" className="segmented-control" role="tablist">
      {tabs.map((tab) => (
        <button
          aria-selected={value === tab.value}
          className={value === tab.value ? 'is-active' : undefined}
          key={tab.value}
          onClick={() => onChange(tab.value)}
          role="tab"
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
