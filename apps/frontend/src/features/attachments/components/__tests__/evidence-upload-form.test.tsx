import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { EvidenceUploadForm } from '../evidence-upload-form';
import { useUploadEvidence } from '../../hooks/use-upload-evidence';

vi.mock('../../hooks/use-upload-evidence', () => ({
  useUploadEvidence: vi.fn()
}));

describe('EvidenceUploadForm', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('rejects more than three files before submit', async () => {
    const user = userEvent.setup();
    vi.mocked(useUploadEvidence).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useUploadEvidence>);

    render(<EvidenceUploadForm requestId="100" />);

    await user.upload(screen.getByLabelText(/upload technician evidence/i), [
      createFile('one.png', 'image/png'),
      createFile('two.png', 'image/png'),
      createFile('three.png', 'image/png'),
      createFile('four.png', 'image/png')
    ]);

    expect(screen.getByText(/upload up to 3 images/i)).toBeInTheDocument();
  });

  it('uploads selected evidence with label', async () => {
    const user = userEvent.setup();
    const mutateAsync = vi.fn().mockResolvedValue({});
    vi.mocked(useUploadEvidence).mockReturnValue({
      mutateAsync,
      isPending: false
    } as unknown as ReturnType<typeof useUploadEvidence>);

    render(<EvidenceUploadForm requestId="100" />);

    await user.selectOptions(screen.getByLabelText(/evidence label/i), 'BEFORE');
    await user.upload(screen.getByLabelText(/upload technician evidence/i), [
      createFile('before.png', 'image/png')
    ]);
    await user.click(screen.getByRole('button', { name: /upload evidence/i }));

    expect(mutateAsync).toHaveBeenCalledWith({
      requestId: '100',
      label: 'BEFORE',
      files: [expect.any(File)]
    });
  });
});

function createFile(name: string, type: string) {
  return new File(['content'], name, { type });
}
