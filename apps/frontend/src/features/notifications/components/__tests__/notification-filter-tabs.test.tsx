import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { NotificationFilterTabs } from '../notification-filter-tabs';

describe('NotificationFilterTabs', () => {
  it('renders unread count and emits filter changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <NotificationFilterTabs
        onChange={onChange}
        unreadCount={2}
        value="unread"
      />
    );

    expect(screen.getByRole('tab', { name: /unread \(2\)/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await user.click(screen.getByRole('tab', { name: /^read$/i }));

    expect(onChange).toHaveBeenCalledWith('read');
  });
});
