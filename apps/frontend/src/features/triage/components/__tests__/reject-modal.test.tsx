import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { RejectModal } from '@/features/triage/components/reject-modal';
import { useRejectRequest } from '@/features/triage/hooks/use-reject-request';

vi.mock('@/features/triage/hooks/use-reject-request', () => ({
  useRejectRequest: vi.fn()
}));

describe('RejectModal', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('focuses reason textarea on open and disables submit for short reason', async () => {
    const user = userEvent.setup();
    vi.mocked(useRejectRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useRejectRequest>);

    render(<RejectModal requestId="100" ticketNo="REQ-2026-000100" />);

    await user.click(screen.getByRole('button', { name: /reject request/i }));

    const reason = screen.getByLabelText(/reason/i);
    expect(reason).toHaveFocus();
    await user.type(reason, 'abcd');
    expect(screen.getByRole('button', { name: /^reject$/i })).toBeDisabled();
  });

  it('closes on Escape and returns focus to trigger button', async () => {
    const user = userEvent.setup();
    vi.mocked(useRejectRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useRejectRequest>);

    render(<RejectModal requestId="100" ticketNo="REQ-2026-000100" />);

    const trigger = screen.getByRole('button', { name: /reject request/i });
    await user.click(trigger);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
