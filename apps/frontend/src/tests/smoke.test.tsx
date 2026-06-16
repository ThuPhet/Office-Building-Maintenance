import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { HomePage } from '@/pages/home-page';

describe('landing page smoke test', () => {
  it('renders the public FacilityOS landing page', () => {
    render(
      <MemoryRouter
        future={{
          v7_relativeSplatPath: true,
          v7_startTransition: true
        }}
      >
        <HomePage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', {
        name: /Manage facility operations smarter, faster, and with full visibility/i
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Login \/ Sign up/i })
    ).toHaveAttribute('href', '/login');
    expect(
      screen.getByRole('heading', {
        name: /Everything teams need to keep buildings running smoothly/i
      })
    ).toBeInTheDocument();
  });
});
