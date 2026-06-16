import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { RequireRole } from '@/app/guards/require-role';
import { useAuthStore } from '@/features/auth/state/auth.store';

describe('RequireRole', () => {
  it('redirects users with the wrong role to forbidden page', () => {
    useAuthStore.getState().setSession('access-token', {
      id: '1',
      username: 'employee.demo',
      email: 'employee@facilityos.local',
      fullName: 'Employee Demo',
      role: 'EMPLOYEE'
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
              <RequireRole allowedRoles={['MANAGER']}>
                <div>Manager content</div>
              </RequireRole>
            }
            path="/manager/dashboard"
          />
          <Route element={<div>Forbidden page</div>} path="/403" />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Forbidden page')).toBeInTheDocument();
    expect(screen.queryByText('Manager content')).not.toBeInTheDocument();
  });
});
