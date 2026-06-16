import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FilePicker } from '../file-picker';

describe('FilePicker', () => {
  it('rejects the fourth file', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const files = [
      createFile('one.png', 'image/png'),
      createFile('two.png', 'image/png'),
      createFile('three.png', 'image/png')
    ];
    render(<FilePicker files={files} onChange={onChange} />);

    await user.upload(screen.getByLabelText(/upload current status photo/i), [
      createFile('four.png', 'image/png')
    ]);

    expect(screen.getByText(/upload up to 3 images/i)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('rejects non-image files', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FilePicker files={[]} onChange={onChange} />);

    await user.upload(screen.getByLabelText(/upload current status photo/i), [
      createFile('notes.txt', 'image/png')
    ]);

    expect(screen.getByText(/only jpg, jpeg, or png/i)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});

function createFile(name: string, type: string) {
  return new File(['content'], name, { type });
}
