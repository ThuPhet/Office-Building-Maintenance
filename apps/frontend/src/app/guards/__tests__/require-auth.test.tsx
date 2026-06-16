import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { RequireAuth } from '@/app/guards/require-auth';
import { useAuthStore } from '@/features/auth/state/auth.store';

describe('RequireAuth', () => {
  it('redirects unauthenticated users to login', () => {
    useAuthStore.setState({
      accessToken: null,
      user: null,
      status: 'unauthenticated'
    });

    render(
      <MemoryRouter
        future={{
          v7_relativeSplatPath: true,
          v7_startTransition: true
        }}
        initialEntries={['/manager/dashboard']}
      >
        <Routes>
          <Route
            element={
              <RequireAuth>
                <div>Protected content</div>
              </RequireAuth>
            }
            path="/manager/dashboard"
          />
          <Route element={<div>Login page</div>} path="/login" />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });
});
