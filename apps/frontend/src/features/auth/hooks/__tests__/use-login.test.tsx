import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PropsWithChildren } from 'react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation
} from 'react-router-dom';

import { useLogin } from '@/features/auth/hooks/use-login';
import { useAuthStore } from '@/features/auth/state/auth.store';
import { configureApiClient } from '@/shared/lib/api-client';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter
          future={{
            v7_relativeSplatPath: true,
            v7_startTransition: true
          }}
          initialEntries={['/login']}
        >
          {children}
        </MemoryRouter>
      </QueryClientProvider>
    );
  };
}

function LoginHarness() {
  const loginMutation = useLogin();

  return (
    <button
      onClick={() =>
        loginMutation.mutate({
          identifier: 'manager.demo',
          password: 'FacilityOS2026!'
        })
      }
      type="button"
    >
      Login
    </button>
  );
}

function LocationProbe() {
  const location = useLocation();

  return <span data-testid="path">{location.pathname}</span>;
}

describe('useLogin', () => {
  beforeEach(() => {
    useAuthStore.setState({
      accessToken: null,
      user: null,
      status: 'unauthenticated'
    });
    configureApiClient({
      getAccessToken: () => useAuthStore.getState().accessToken
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stores session and redirects by role after login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              accessToken: 'access-token',
              user: {
                id: '3',
                username: 'manager.demo',
                email: 'manager@facilityos.local',
                fullName: 'Manager Demo',
                role: 'MANAGER'
              }
            }
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      )
    );

    render(
      <Routes>
        <Route
          path="*"
          element={
            <>
              <LoginHarness />
              <LocationProbe />
            </>
          }
        />
      </Routes>,
      { wrapper: createWrapper() }
    );

    await userEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByTestId('path')).toHaveTextContent(
        '/manager/dashboard'
      );
    });

    expect(useAuthStore.getState().accessToken).toBe('access-token');
    expect(useAuthStore.getState().user?.role).toBe('MANAGER');
  });
});
