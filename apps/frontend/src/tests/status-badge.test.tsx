import { render } from '@testing-library/react';

import { StatusBadge } from '@/shared/ui/status-badge';

describe('StatusBadge', () => {
  it('rejects non-canonical status codes at runtime', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {
      return undefined;
    });

    expect(() => render(<StatusBadge status={'New' as never} />)).toThrowError(
      /Unknown request status code/i
    );

    consoleError.mockRestore();
  });
});
