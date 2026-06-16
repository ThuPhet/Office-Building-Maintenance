import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ReopenModal } from '../reopen-modal';
import { useReopenRequest } from '../../hooks/use-reopen-request';

vi.mock('../../hooks/use-reopen-request', () => ({
  useReopenRequest: vi.fn()
}));

describe('ReopenModal', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('uses additional-work title for Resolved requests and blocks short reason', async () => {
    const user = userEvent.setup();
    vi.mocked(useReopenRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useReopenRequest>);

    render(
      <ReopenModal
        currentStatus="Resolved"
        requestId="100"
        ticketNo="REQ-2026-000100"
      />
    );

    await user.click(screen.getByRole('button', { name: /reopen request/i }));

    expect(screen.getByText(/reopen for additional work/i)).toBeInTheDocument();
    const reason = screen.getByLabelText(/reason/i);
    expect(reason).toHaveFocus();
    await user.type(reason, 'bad');

    expect(screen.getByText(/reason must be at least 5 characters/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^reopen$/i })).toBeDisabled();
  });

  it('uses re-triage title for Closed requests and submits reason', async () => {
    const user = userEvent.setup();
    const mutateAsync = vi.fn().mockResolvedValue({});
    const onReopened = vi.fn();
    vi.mocked(useReopenRequest).mockReturnValue({
      mutateAsync,
      isPending: false
    } as unknown as ReturnType<typeof useReopenRequest>);

    render(
      <ReopenModal
        currentStatus="Closed"
        onReopened={onReopened}
        requestId="100"
        ticketNo="REQ-2026-000100"
      />
    );

    await user.click(screen.getByRole('button', { name: /reopen request/i }));
    expect(screen.getByText(/reopen for re-triage/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/reason/i), 'Quality check failed');
    await user.click(screen.getByRole('button', { name: /^reopen$/i }));

    expect(mutateAsync).toHaveBeenCalledWith({
      requestId: '100',
      payload: {
        reason: 'Quality check failed'
      }
    });
    expect(onReopened).toHaveBeenCalledWith('Request reopened for re-triage.');
  });

  it('closes on Escape and restores focus', async () => {
    const user = userEvent.setup();
    vi.mocked(useReopenRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useReopenRequest>);

    render(
      <ReopenModal
        currentStatus="Resolved"
        requestId="100"
        ticketNo="REQ-2026-000100"
      />
    );

    const trigger = screen.getByRole('button', { name: /reopen request/i });
    await user.click(trigger);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
