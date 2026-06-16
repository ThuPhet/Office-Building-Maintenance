import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CloseModal } from '../close-modal';
import { useCloseRequest } from '../../hooks/use-close-request';

vi.mock('../../hooks/use-close-request', () => ({
  useCloseRequest: vi.fn()
}));

describe('CloseModal', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('focuses closing note on open and allows blank note submit', async () => {
    const user = userEvent.setup();
    const mutateAsync = vi.fn().mockResolvedValue({});
    vi.mocked(useCloseRequest).mockReturnValue({
      mutateAsync,
      isPending: false
    } as unknown as ReturnType<typeof useCloseRequest>);

    render(<CloseModal requestId="100" ticketNo="REQ-2026-000100" />);

    await user.click(screen.getByRole('button', { name: /close request/i }));

    const note = screen.getByLabelText(/closing note/i);
    expect(note).toHaveFocus();
    await user.click(screen.getByRole('button', { name: /^close$/i }));

    expect(mutateAsync).toHaveBeenCalledWith({
      requestId: '100',
      payload: {
        closingNote: undefined
      }
    });
  });

  it('shows inline error for notes shorter than five characters', async () => {
    const user = userEvent.setup();
    vi.mocked(useCloseRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useCloseRequest>);

    render(<CloseModal requestId="100" ticketNo="REQ-2026-000100" />);

    await user.click(screen.getByRole('button', { name: /close request/i }));
    await user.type(screen.getByLabelText(/closing note/i), 'bad');
    await user.click(screen.getByRole('button', { name: /^close$/i }));

    expect(
      await screen.findByText(/empty or at least 5 characters/i)
    ).toBeInTheDocument();
  });

  it('closes on Escape and restores focus', async () => {
    const user = userEvent.setup();
    vi.mocked(useCloseRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useCloseRequest>);

    render(<CloseModal requestId="100" ticketNo="REQ-2026-000100" />);

    const trigger = screen.getByRole('button', { name: /close request/i });
    await user.click(trigger);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
