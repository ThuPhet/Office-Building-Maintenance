import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { PropsWithChildren } from 'react';

import { useCreateRequest } from '@/features/requests/hooks/use-create-request';
import type { CreateRequestInput } from '@/features/requests/types/request.types';

import { createRequest } from '../../api/requests.api';

vi.mock('../../api/requests.api', () => ({
  createRequest: vi.fn()
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useCreateRequest', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('submits a request and invalidates employee request queries', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false }
      }
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const mockCreateRequest = vi.mocked(createRequest);
    const payload: CreateRequestInput = {
      payload: {
        title: 'Leaking sink on floor 2',
        locationId: 1
      },
      files: []
    };

    mockCreateRequest.mockResolvedValue({
      id: '100',
      ticketNo: 'REQ-2026-000100',
      status: 'Submitted',
      createdAt: new Date().toISOString(),
      attachments: []
    });

    const { result } = renderHook(() => useCreateRequest(), {
      wrapper: createWrapper(queryClient)
    });

    await act(async () => {
      await result.current.mutateAsync(payload);
    });

    expect(mockCreateRequest).toHaveBeenCalledWith(payload);
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['employee-requests']
      });
    });
  });
});
