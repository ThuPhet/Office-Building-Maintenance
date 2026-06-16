import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ResolveModal } from '../resolve-modal';
import { useResolveTask } from '../../hooks/use-resolve-task';

vi.mock('../../hooks/use-resolve-task', () => ({
  useResolveTask: vi.fn()
}));

describe('ResolveModal', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('focuses completion note and blocks short notes', async () => {
    const user = userEvent.setup();
    vi.mocked(useResolveTask).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useResolveTask>);

    render(<ResolveModal requestId="100" ticketNo="REQ-2026-000100" />);

    await user.click(screen.getByRole('button', { name: /mark as resolved/i }));

    const note = screen.getByLabelText(/completion note/i);
    expect(note).toHaveFocus();
    await user.type(note, 'abcd');
    expect(screen.getByRole('button', { name: /^resolve$/i })).toBeDisabled();
  });

  it('submits completion note to resolve task', async () => {
    const user = userEvent.setup();
    const mutateAsync = vi.fn().mockResolvedValue({});
    vi.mocked(useResolveTask).mockReturnValue({
      mutateAsync,
      isPending: false
    } as unknown as ReturnType<typeof useResolveTask>);

    render(<ResolveModal requestId="100" ticketNo="REQ-2026-000100" />);

    await user.click(screen.getByRole('button', { name: /mark as resolved/i }));
    await user.type(
      screen.getByLabelText(/completion note/i),
      'Replaced relay and verified cooling'
    );
    await user.click(screen.getByRole('button', { name: /^resolve$/i }));

    expect(mutateAsync).toHaveBeenCalledWith({
      requestId: '100',
      payload: {
        completionNote: 'Replaced relay and verified cooling'
      }
    });
  });
});
