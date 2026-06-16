import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { RegisterRequestForm } from '@/features/registration/components/register-request-form';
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
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
}

describe('RegisterRequestForm', () => {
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

  it('blocks invalid client-side input', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    render(<RegisterRequestForm onSuccess={vi.fn()} />, {
      wrapper: createWrapper()
    });

    await userEvent.click(
      screen.getByRole('button', { name: /submit request/i })
    );

    expect(
      screen.getByText(/full name must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('submits successfully without storing an auth session', async () => {
    const onSuccess = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              id: '42',
              status: 'PendingApproval',
              createdAt: '2026-04-25T10:00:00.000Z'
            }
          }),
          {
            status: 201,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      )
    );

    render(<RegisterRequestForm onSuccess={onSuccess} />, {
      wrapper: createWrapper()
    });

    await fillValidForm();
    await userEvent.click(
      screen.getByRole('button', { name: /submit request/i })
    );

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('maps duplicate username conflicts to the username field', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: 'CONFLICT',
              message: 'Username or email already in use',
              details: { field: 'username' }
            }
          }),
          {
            status: 409,
            headers: { 'Content-Type': 'application/json' }
          }
        )
      )
    );

    render(<RegisterRequestForm onSuccess={vi.fn()} />, {
      wrapper: createWrapper()
    });

    await fillValidForm();
    await userEvent.click(
      screen.getByRole('button', { name: /submit request/i })
    );

    expect(
      await screen.findByText(/this value is already in use/i)
    ).toBeInTheDocument();
  });
});

async function fillValidForm() {
  await userEvent.type(screen.getByLabelText(/full name/i), 'New Employee');
  await userEvent.type(screen.getByLabelText(/^username/i), 'new.employee');
  await userEvent.type(
    screen.getByLabelText(/^email/i),
    'new.employee@facilityos.local'
  );
  await userEvent.type(
    screen.getByLabelText(/^password/i),
    'StrongPassword123!'
  );
}
