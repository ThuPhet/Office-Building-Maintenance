import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AddWorkLogModal } from '../add-work-log-modal';
import { useAddWorkLog } from '../../hooks/use-add-work-log';

vi.mock('../../hooks/use-add-work-log', () => ({
  useAddWorkLog: vi.fn()
}));

describe('AddWorkLogModal', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('focuses note field on open and submits the selected transition', async () => {
    const user = userEvent.setup();
    const mutateAsync = vi.fn().mockResolvedValue({});
    vi.mocked(useAddWorkLog).mockReturnValue({
      mutateAsync,
      isPending: false
    } as unknown as ReturnType<typeof useAddWorkLog>);

    render(
      <AddWorkLogModal
        mode="start"
        requestId="100"
        ticketNo="REQ-2026-000100"
      />
    );

    await user.click(screen.getByRole('button', { name: /start work/i }));

    const note = screen.getByLabelText(/start note/i);
    expect(note).toHaveFocus();
    await user.type(note, 'Starting diagnostics now');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(mutateAsync).toHaveBeenCalledWith({
      requestId: '100',
      payload: {
        logNote: 'Starting diagnostics now',
        statusTransition: 'START_WORK',
        timeSpentMinutes: undefined
      }
    });
  });

  it('closes on Escape and returns focus to trigger', async () => {
    const user = userEvent.setup();
    vi.mocked(useAddWorkLog).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useAddWorkLog>);

    render(
      <AddWorkLogModal
        mode="log"
        requestId="100"
        ticketNo="REQ-2026-000100"
      />
    );

    const trigger = screen.getByRole('button', { name: /add work log/i });
    await user.click(trigger);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
