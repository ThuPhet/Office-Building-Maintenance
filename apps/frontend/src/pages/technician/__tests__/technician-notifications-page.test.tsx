import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { TechnicianNotificationsPage } from '../technician-notifications-page';
import { useMarkAllNotificationsRead } from '@/features/notifications/hooks/use-mark-all-notifications-read';
import { useMarkNotificationRead } from '@/features/notifications/hooks/use-mark-notification-read';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';
import { useUnreadCount } from '@/features/notifications/hooks/use-unread-count';

vi.mock('@/features/notifications/hooks/use-notifications', () => ({
  useNotifications: vi.fn()
}));

vi.mock('@/features/notifications/hooks/use-unread-count', () => ({
  useUnreadCount: vi.fn()
}));

vi.mock('@/features/notifications/hooks/use-mark-notification-read', () => ({
  useMarkNotificationRead: vi.fn()
}));

vi.mock('@/features/notifications/hooks/use-mark-all-notifications-read', () => ({
  useMarkAllNotificationsRead: vi.fn()
}));

const markRead = vi.fn();
const markAllRead = vi.fn();

describe('TechnicianNotificationsPage', () => {
  beforeEach(() => {
    vi.mocked(useNotifications).mockReturnValue({
      data: {
        items: [
          {
            id: '1',
            notificationType: 'TASK_ASSIGNED',
            title: 'New task assigned',
            message: 'A new task is ready.',
            requestId: '100',
            isRead: false,
            createdAt: '2026-04-30T08:00:00.000Z'
          }
        ],
        meta: {
          page: 1,
          pageSize: 5,
          total: 1,
          totalPages: 1
        }
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn()
    } as unknown as ReturnType<typeof useNotifications>);
    vi.mocked(useUnreadCount).mockReturnValue({
      data: 2
    } as unknown as ReturnType<typeof useUnreadCount>);
    vi.mocked(useMarkNotificationRead).mockReturnValue({
      mutateAsync: markRead,
      isPending: false
    } as unknown as ReturnType<typeof useMarkNotificationRead>);
    vi.mocked(useMarkAllNotificationsRead).mockReturnValue({
      mutate: markAllRead,
      isPending: false
    } as unknown as ReturnType<typeof useMarkAllNotificationsRead>);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders unread default view and mark-all action', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <TechnicianNotificationsPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/notifications center/i)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /unread \(2\)/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText(/new task assigned/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /mark all as read/i }));

    expect(markAllRead).toHaveBeenCalled();
  });
});
